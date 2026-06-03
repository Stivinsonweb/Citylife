import { AppNotification } from '@/data/notificationsData';
import { requireSupabase, newId, throwIfError, formatDbTimestamp } from '@/lib/supabaseHelpers';

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  type: AppNotification['type'];
  recipient_user_id: string | null;
  sender_name: string | null;
  report_id: string | null;
  read_at: string | null;
  created_at: string;
}

function mapRow(row: NotificationRow): AppNotification {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    type: row.type,
    timestamp: formatDbTimestamp(row.created_at),
    read: row.read_at != null,
    recipientUserId: row.recipient_user_id ?? undefined,
    reportId: row.report_id ?? undefined,
    senderName: row.sender_name ?? undefined,
  };
}

function visible(n: AppNotification, userId?: string | null): boolean {
  if (!n.recipientUserId) return true;
  if (!userId) return false;
  return n.recipientUserId === userId;
}

export const notificationsSupabase = {
  async getAll(userId?: string | null): Promise<AppNotification[]> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });
    throwIfError(error, 'notifications');
    return ((data ?? []) as NotificationRow[]).map(mapRow).filter((n) => visible(n, userId));
  },

  async pushForUser(
    recipientUserId: string,
    payload: Omit<AppNotification, 'id' | 'timestamp' | 'read' | 'recipientUserId'>,
  ): Promise<AppNotification[]> {
    const supabase = requireSupabase();
    const { error } = await supabase.from('notifications').insert({
      id: newId('n'),
      title: payload.title,
      message: payload.message,
      type: payload.type,
      recipient_user_id: recipientUserId,
      sender_name: payload.senderName ?? null,
      report_id: payload.reportId ?? null,
    });
    throwIfError(error, 'push notification');
    return notificationsSupabase.getAll(recipientUserId);
  },

  async markAsRead(id: string, userId?: string | null): Promise<AppNotification[]> {
    const supabase = requireSupabase();
    const { error } = await supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', id);
    throwIfError(error, 'mark read');
    return notificationsSupabase.getAll(userId);
  },

  async markAllRead(userId?: string | null): Promise<AppNotification[]> {
    if (!userId) return notificationsSupabase.getAll(userId);
    const supabase = requireSupabase();
    const { error } = await supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('recipient_user_id', userId)
      .is('read_at', null);
    throwIfError(error, 'mark all read');
    return notificationsSupabase.getAll(userId);
  },

  async deleteNotification(id: string, userId?: string | null): Promise<AppNotification[]> {
    const supabase = requireSupabase();
    const { error } = await supabase.from('notifications').delete().eq('id', id);
    throwIfError(error, 'delete notification');
    return notificationsSupabase.getAll(userId);
  },
};
