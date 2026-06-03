import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/constants';
import { BlockedUserRecord } from '@/types';
import { withSupabase } from '@/services/withSupabase';
import { socialSupabase } from '@/services/supabase/socialSupabase';

async function readAllLocal(): Promise<BlockedUserRecord[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.BLOCKED_USERS);
  return raw ? (JSON.parse(raw) as BlockedUserRecord[]) : [];
}

async function writeAllLocal(records: BlockedUserRecord[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.BLOCKED_USERS, JSON.stringify(records));
}

export const blockService = {
  async blockUser(blockerId: string, blockedId: string): Promise<void> {
    return withSupabase(
      async () => {
        if (blockerId === blockedId) return;
        const records = await readAllLocal();
        if (records.some((r) => r.blockerId === blockerId && r.blockedId === blockedId)) return;
        records.push({ blockerId, blockedId, blockedAt: new Date().toISOString() });
        await writeAllLocal(records);
      },
      () => socialSupabase.blockUser(blockerId, blockedId),
    );
  },

  async unblockUser(blockerId: string, blockedId: string): Promise<void> {
    return withSupabase(
      async () => {
        const records = await readAllLocal();
        await writeAllLocal(records.filter((r) => !(r.blockerId === blockerId && r.blockedId === blockedId)));
      },
      () => socialSupabase.unblockUser(blockerId, blockedId),
    );
  },

  async isBlocked(blockerId: string, blockedId: string): Promise<boolean> {
    return withSupabase(
      async () => {
        const records = await readAllLocal();
        return records.some((r) => r.blockerId === blockerId && r.blockedId === blockedId);
      },
      () => socialSupabase.isBlocked(blockerId, blockedId),
    );
  },

  async isEitherBlocked(userId: string, peerId: string): Promise<boolean> {
    return withSupabase(
      async () => {
        const records = await readAllLocal();
        return records.some(
          (r) =>
            (r.blockerId === userId && r.blockedId === peerId) ||
            (r.blockerId === peerId && r.blockedId === userId),
        );
      },
      () => socialSupabase.isEitherBlocked(userId, peerId),
    );
  },

  async getBlockedIds(userId: string): Promise<string[]> {
    return withSupabase(
      async () => {
        const records = await readAllLocal();
        return records.filter((r) => r.blockerId === userId).map((r) => r.blockedId);
      },
      () => socialSupabase.getBlockedIds(userId),
    );
  },

  async getInaccessiblePeerIds(userId: string): Promise<Set<string>> {
    return withSupabase(
      async () => {
        const records = await readAllLocal();
        const peers = new Set<string>();
        for (const r of records) {
          if (r.blockerId === userId) peers.add(r.blockedId);
          if (r.blockedId === userId) peers.add(r.blockerId);
        }
        return peers;
      },
      () => socialSupabase.getInaccessiblePeerIds(userId),
    );
  },
};
