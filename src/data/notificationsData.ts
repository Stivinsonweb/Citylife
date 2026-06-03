export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'alert' | 'event' | 'payment' | 'security';
  timestamp: string;
  read: boolean;
  /** Si está definido, solo lo ve ese usuario (reportes, alertas dirigidas). */
  recipientUserId?: string;
  reportId?: string;
  senderName?: string;
}

/** Sin notificaciones demo. */
export const DEFAULT_NOTIFICATIONS: AppNotification[] = [];
