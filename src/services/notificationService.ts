import AsyncStorage from '@react-native-async-storage/async-storage';

import { STORAGE_KEYS } from '@/constants';

import { AppNotification } from '@/data/notificationsData';
import { withSupabase } from '@/services/withSupabase';
import { notificationsSupabase } from '@/services/supabase/notificationsSupabase';

function isVisibleToUser(notification: AppNotification, userId?: string | null): boolean {
  if (!notification.recipientUserId) return true;
  if (!userId) return false;
  return notification.recipientUserId === userId;
}

async function readAllLocal(): Promise<AppNotification[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
  if (raw) return JSON.parse(raw) as AppNotification[];
  await AsyncStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify([]));
  return [];
}

async function saveAllLocal(notifications: AppNotification[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
}

export const notificationService = {
  async getAll(userId?: string | null): Promise<AppNotification[]> {
    return withSupabase(
      async () => (await readAllLocal()).filter((n) => isVisibleToUser(n, userId)),
      () => notificationsSupabase.getAll(userId),
    );
  },

  async saveAll(notifications: AppNotification[]): Promise<void> {
    await saveAllLocal(notifications);
  },

  async pushForUser(
    recipientUserId: string,
    data: Omit<AppNotification, 'id' | 'timestamp' | 'read' | 'recipientUserId'>,
  ): Promise<AppNotification[]> {
    return withSupabase(
      async () => {
        const all = await readAllLocal();
        const entry: AppNotification = {
          id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: 'Ahora',
          read: false,
          recipientUserId,
          ...data,
        };
        all.unshift(entry);
        await saveAllLocal(all);
        return all.filter((n) => isVisibleToUser(n, recipientUserId));
      },
      () => notificationsSupabase.pushForUser(recipientUserId, data),
    );
  },

  async markAsRead(id: string, userId?: string | null): Promise<AppNotification[]> {
    return withSupabase(
      async () => {
        const all = await readAllLocal();
        const updated = all.map((n) => (n.id === id ? { ...n, read: true } : n));
        await saveAllLocal(updated);
        return updated.filter((n) => isVisibleToUser(n, userId));
      },
      () => notificationsSupabase.markAsRead(id, userId),
    );
  },

  async markAllRead(userId?: string | null): Promise<AppNotification[]> {
    return withSupabase(
      async () => {
        const all = await readAllLocal();
        const updated = all.map((n) => (isVisibleToUser(n, userId) ? { ...n, read: true } : n));
        await saveAllLocal(updated);
        return updated.filter((n) => isVisibleToUser(n, userId));
      },
      () => notificationsSupabase.markAllRead(userId),
    );
  },

  async deleteNotification(id: string, userId?: string | null): Promise<AppNotification[]> {
    return withSupabase(
      async () => {
        const all = await readAllLocal();
        const updated = all.filter((n) => n.id !== id);
        await saveAllLocal(updated);
        return updated.filter((n) => isVisibleToUser(n, userId));
      },
      () => notificationsSupabase.deleteNotification(id, userId),
    );
  },
};
