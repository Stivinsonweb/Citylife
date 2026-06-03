import { STORAGE_KEYS, INCIDENT_RECIPIENT_OPTIONS } from '@/constants';
import { IncidentReport, IncidentRecipientRole, IncidentReportStatus, User } from '@/types';
import { storageService } from '@/services/storageService';
import { authService } from '@/services/authService';
import { notificationService } from '@/services/notificationService';
import { withSupabase } from '@/services/withSupabase';
import { incidentsSupabase } from '@/services/supabase/incidentsSupabase';

async function loadReports(): Promise<IncidentReport[]> {
  return (await storageService.getItem<IncidentReport[]>(STORAGE_KEYS.INCIDENT_REPORTS)) ?? [];
}

async function saveReports(reports: IncidentReport[]): Promise<void> {
  await storageService.setItem(STORAGE_KEYS.INCIDENT_REPORTS, reports);
}

async function resolveRecipientUserIds(role: IncidentRecipientRole): Promise<string[]> {
  const registry = await authService.getRegistry();
  const ids = registry.filter((a) => a.active !== false && a.userType === role).map((a) => a.id);
  if (ids.length > 0) return ids;
  if (role === 'superadmin') return ['superadmin-1'];
  return ['superadmin-1'];
}

function recipientLabel(role: IncidentRecipientRole): string {
  return INCIDENT_RECIPIENT_OPTIONS.find((o) => o.role === role)?.label ?? role;
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('es-CO', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const incidentReportService = {
  getRecipientOptions: () => INCIDENT_RECIPIENT_OPTIONS,

  async getByAuthor(authorId: string): Promise<IncidentReport[]> {
    return withSupabase(
      async () => {
        const all = await loadReports();
        return all
          .filter((r) => r.authorId === authorId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      },
      () => incidentsSupabase.getByAuthor(authorId),
    );
  },

  async getForRecipient(recipientUserId: string): Promise<IncidentReport[]> {
    return withSupabase(
      async () => {
        const all = await loadReports();
        return all
          .filter((r) => r.recipientUserIds.includes(recipientUserId))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      },
      () => incidentsSupabase.getForRecipient(recipientUserId),
    );
  },

  async submitReport(
    author: Pick<User, 'id' | 'name' | 'city'>,
    recipientRole: IncidentRecipientRole,
    description: string,
  ): Promise<IncidentReport> {
    const trimmed = description.trim();
    if (trimmed.length < 10) {
      throw new Error('Describe el incidente con al menos 10 caracteres.');
    }

    return withSupabase(
      async () => {
        const recipientUserIds = await resolveRecipientUserIds(recipientRole);
        const now = new Date().toISOString();
        const report: IncidentReport = {
          id: `report-${Date.now()}`,
          authorId: author.id,
          authorName: author.name,
          authorCity: author.city,
          recipientRole,
          recipientLabel: recipientLabel(recipientRole),
          recipientUserIds,
          description: trimmed,
          status: 'enviado',
          createdAt: now,
          updatedAt: now,
        };

        const all = await loadReports();
        all.unshift(report);
        await saveReports(all);

        const preview = trimmed.length > 80 ? `${trimmed.slice(0, 80)}…` : trimmed;
        await Promise.all(
          recipientUserIds.map((recipientUserId) =>
            notificationService.pushForUser(recipientUserId, {
              title: 'Nuevo reporte ciudadano',
              message: `${author.name} (${author.city}): ${preview}`,
              type: 'security',
              reportId: report.id,
              senderName: author.name,
            }),
          ),
        );

        return report;
      },
      () => incidentsSupabase.submitReport(author, recipientRole, description),
    );
  },

  async updateStatus(reportId: string, status: IncidentReportStatus): Promise<IncidentReport | null> {
    return withSupabase(
      async () => {
        const all = await loadReports();
        const index = all.findIndex((r) => r.id === reportId);
        if (index < 0) return null;

        const updated: IncidentReport = {
          ...all[index],
          status,
          updatedAt: new Date().toISOString(),
        };
        all[index] = updated;
        await saveReports(all);

        await notificationService.pushForUser(updated.authorId, {
          title: 'Actualización de tu reporte',
          message: `Tu reporte a ${updated.recipientLabel} ahora está: ${status.replace('_', ' ')}.`,
          type: 'security',
          reportId: updated.id,
        });

        return updated;
      },
      () => incidentsSupabase.updateStatus(reportId, status),
    );
  },

  formatTimestamp,
};
