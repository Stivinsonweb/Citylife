import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/constants';
import { UserPresence } from '@/types';

const EMPTY_PRESENCE: Record<string, UserPresence> = {};

async function readAll(): Promise<Record<string, UserPresence>> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.USER_PRESENCE);
  if (raw) return JSON.parse(raw) as Record<string, UserPresence>;
  await AsyncStorage.setItem(STORAGE_KEYS.USER_PRESENCE, JSON.stringify(EMPTY_PRESENCE));
  return { ...EMPTY_PRESENCE };
}

async function writeAll(data: Record<string, UserPresence>): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.USER_PRESENCE, JSON.stringify(data));
}

export const presenceService = {
  async getPresence(userId: string): Promise<UserPresence | null> {
    const all = await readAll();
    return all[userId] ?? null;
  },

  async setOnline(userId: string, isOnline: boolean): Promise<void> {
    const all = await readAll();
    const now = new Date().toISOString();
    all[userId] = {
      userId,
      isOnline,
      lastSeenAt: now,
    };
    if (!isOnline) {
      all[userId].lastSeenAt = now;
    }
    await writeAll(all);
  },

  async touchLastSeen(userId: string): Promise<void> {
    const all = await readAll();
    const current = all[userId] ?? { userId, isOnline: true, lastSeenAt: new Date().toISOString() };
    all[userId] = { ...current, isOnline: true, lastSeenAt: new Date().toISOString() };
    await writeAll(all);
  },

  async markOffline(userId: string): Promise<void> {
    await presenceService.setOnline(userId, false);
  },
};
