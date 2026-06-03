import { IncidentReport, IncidentRecipientRole, IncidentReportStatus, User } from '@/types';
import { INCIDENT_RECIPIENT_OPTIONS } from '@/constants';
import { requireSupabase, newId, throwIfError } from '@/lib/supabaseHelpers';
import { notificationsSupabase } from '@/services/supabase/notificationsSupabase';

function recipientLabel(role: IncidentRecipientRole): string {
  return INCIDENT_RECIPIENT_OPTIONS.find((o) => o.role === role)?.label ?? role;
}

async function mapReport(row: Record<string, unknown>): Promise<IncidentReport> {
  const supabase = requireSupabase();
  const { data: recipients } = await supabase
    .from('incident_report_recipients')
    .select('user_id')
    .eq('report_id', row.id as string);
  return {
    id: row.id as string,
    authorId: row.author_id as string,
    authorName: row.author_name as string,
    authorCity: row.author_city as string,
    recipientRole: row.recipient_role as IncidentRecipientRole,
    recipientLabel: row.recipient_label as string,
    recipientUserIds: (recipients ?? []).map((r) => r.user_id as string),
    description: row.description as string,
    status: row.status as IncidentReportStatus,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

async function resolveRecipientUserIds(role: IncidentRecipientRole): Promise<string[]> {
  const supabase = requireSupabase();
  const { data } = await supabase.from('users').select('id').eq('user_type', role).eq('active', true);
  const ids = (data ?? []).map((r) => r.id as string);
  return ids.length > 0 ? ids : ['superadmin-1'];
}

export const incidentsSupabase = {
  async getByAuthor(authorId: string): Promise<IncidentReport[]> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('incident_reports')
      .select('*')
      .eq('author_id', authorId)
      .order('created_at', { ascending: false });
    throwIfError(error, 'incidents author');
    return Promise.all((data ?? []).map(mapReport));
  },

  async getForRecipient(recipientUserId: string): Promise<IncidentReport[]> {
    const supabase = requireSupabase();
    const { data: links } = await supabase
      .from('incident_report_recipients')
      .select('report_id')
      .eq('user_id', recipientUserId);
    const ids = (links ?? []).map((l) => l.report_id as string);
    if (ids.length === 0) return [];
    const { data, error } = await supabase
      .from('incident_reports')
      .select('*')
      .in('id', ids)
      .order('created_at', { ascending: false });
    throwIfError(error, 'incidents recipient');
    return Promise.all((data ?? []).map(mapReport));
  },

  async submitReport(
    author: Pick<User, 'id' | 'name' | 'city'>,
    recipientRole: IncidentRecipientRole,
    description: string,
  ): Promise<IncidentReport> {
    const trimmed = description.trim();
    if (trimmed.length < 10) throw new Error('Describe el incidente con al menos 10 caracteres.');

    const recipientUserIds = await resolveRecipientUserIds(recipientRole);
    const supabase = requireSupabase();
    const id = newId('report');
    const now = new Date().toISOString();

    const { error } = await supabase.from('incident_reports').insert({
      id,
      author_id: author.id,
      author_name: author.name,
      author_city: author.city,
      recipient_role: recipientRole,
      recipient_label: recipientLabel(recipientRole),
      description: trimmed,
      status: 'enviado',
      created_at: now,
      updated_at: now,
    });
    throwIfError(error, 'incident insert');

    await supabase.from('incident_report_recipients').insert(
      recipientUserIds.map((user_id) => ({ report_id: id, user_id, notified_at: now })),
    );

    const preview = trimmed.length > 80 ? `${trimmed.slice(0, 80)}…` : trimmed;
    await Promise.all(
      recipientUserIds.map((uid) =>
        notificationsSupabase.pushForUser(uid, {
          title: 'Nuevo reporte ciudadano',
          message: `${author.name} (${author.city}): ${preview}`,
          type: 'security',
          reportId: id,
          senderName: author.name,
        }),
      ),
    );

    const { data } = await supabase.from('incident_reports').select('*').eq('id', id).single();
    return mapReport(data!);
  },

  async updateStatus(reportId: string, status: IncidentReportStatus): Promise<IncidentReport | null> {
    const supabase = requireSupabase();
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('incident_reports')
      .update({ status, updated_at: now })
      .eq('id', reportId);
    throwIfError(error, 'incident status');
    const { data } = await supabase.from('incident_reports').select('*').eq('id', reportId).single();
    if (!data) return null;
    const report = await mapReport(data);
    await notificationsSupabase.pushForUser(report.authorId, {
      title: 'Actualización de tu reporte',
      message: `Tu reporte a ${report.recipientLabel} ahora está: ${status.replace('_', ' ')}.`,
      type: 'security',
      reportId: report.id,
    });
    return report;
  },
};
