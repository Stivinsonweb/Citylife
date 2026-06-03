import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/constants';
import { FriendshipRecord, FriendshipStatus } from '@/types';
import { withSupabase } from '@/services/withSupabase';
import { socialSupabase } from '@/services/supabase/socialSupabase';

function pairKey(a: string, b: string): string {
  return [a, b].sort().join(':');
}

async function readAllLocal(): Promise<FriendshipRecord[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.FRIENDSHIPS);
  return raw ? (JSON.parse(raw) as FriendshipRecord[]) : [];
}

async function writeAllLocal(records: FriendshipRecord[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.FRIENDSHIPS, JSON.stringify(records));
}

function mapLocalStatus(record: FriendshipRecord, userId: string): FriendshipStatus {
  if (record.status === 'accepted') return 'friends';
  if (record.requestedBy === userId) return 'pending_out';
  return 'pending_in';
}

export const friendsService = {
  async getFriendshipStatus(userId: string, peerId: string): Promise<FriendshipStatus> {
    return withSupabase(
      async () => {
        const records = await readAllLocal();
        const record = records.find(
          (r) =>
            (r.userId === userId && r.friendId === peerId) ||
            (r.userId === peerId && r.friendId === userId),
        );
        if (!record) return 'none';
        return mapLocalStatus(record, userId);
      },
      () => socialSupabase.getFriendshipStatus(userId, peerId),
    );
  },

  async sendFriendRequest(fromId: string, toId: string): Promise<FriendshipStatus> {
    return withSupabase(
      async () => {
        if (fromId === toId) return 'none';
        const records = await readAllLocal();
        const existing = records.find(
          (r) =>
            (r.userId === fromId && r.friendId === toId) ||
            (r.userId === toId && r.friendId === fromId),
        );
        if (existing?.status === 'accepted') return 'friends';
        if (existing?.status === 'pending') {
          return existing.requestedBy === fromId ? 'pending_out' : 'pending_in';
        }

        records.push({
          id: pairKey(fromId, toId),
          userId: fromId,
          friendId: toId,
          status: 'pending',
          requestedBy: fromId,
          createdAt: new Date().toISOString(),
        });
        await writeAllLocal(records);
        return 'pending_out';
      },
      () => socialSupabase.sendFriendRequest(fromId, toId),
    );
  },

  async acceptFriendRequest(userId: string, peerId: string): Promise<FriendshipStatus> {
    return withSupabase(
      async () => {
        const records = await readAllLocal();
        const idx = records.findIndex(
          (r) =>
            r.status === 'pending' &&
            ((r.userId === peerId && r.friendId === userId) ||
              (r.userId === userId && r.friendId === peerId)) &&
            r.requestedBy === peerId,
        );
        if (idx === -1) return friendsService.getFriendshipStatus(userId, peerId);

        records[idx] = { ...records[idx], status: 'accepted' };
        await writeAllLocal(records);
        return 'friends';
      },
      () => socialSupabase.acceptFriendRequest(userId, peerId),
    );
  },

  async removeFriend(userId: string, peerId: string): Promise<void> {
    return withSupabase(
      async () => {
        const records = await readAllLocal();
        const filtered = records.filter(
          (r) =>
            !(
              (r.userId === userId && r.friendId === peerId) ||
              (r.userId === peerId && r.friendId === userId)
            ),
        );
        await writeAllLocal(filtered);
      },
      () => socialSupabase.removeFriend(userId, peerId),
    );
  },

  async getFriendIds(userId: string): Promise<string[]> {
    return withSupabase(
      async () => {
        const records = await readAllLocal();
        return records
          .filter((r) => r.status === 'accepted' && (r.userId === userId || r.friendId === userId))
          .map((r) => (r.userId === userId ? r.friendId : r.userId));
      },
      () => socialSupabase.getFriendIds(userId),
    );
  },
};
