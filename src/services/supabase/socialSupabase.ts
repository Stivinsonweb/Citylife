import { FriendshipRecord, FriendshipStatus } from '@/types';
import { requireSupabase, newId, throwIfError } from '@/lib/supabaseHelpers';

function rowToRecord(row: Record<string, unknown>): FriendshipRecord {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    friendId: row.friend_id as string,
    status: row.status as FriendshipRecord['status'],
    requestedBy: row.requested_by as string,
    createdAt: (row.created_at as string) ?? new Date().toISOString(),
  };
}

function mapStatus(record: FriendshipRecord, userId: string): FriendshipStatus {
  if (record.status === 'accepted') return 'friends';
  if (record.requestedBy === userId) return 'pending_out';
  return 'pending_in';
}

export const socialSupabase = {
  async getFriendshipStatus(userId: string, peerId: string): Promise<FriendshipStatus> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('friendships')
      .select('*')
      .or(`user_id.eq.${userId},friend_id.eq.${userId}`);
    throwIfError(error, 'friendship');
    const row = (data ?? []).find(
      (r) =>
        (r.user_id === userId && r.friend_id === peerId) ||
        (r.user_id === peerId && r.friend_id === userId),
    );
    if (!row) return 'none';
    return mapStatus(rowToRecord(row), userId);
  },

  async sendFriendRequest(fromId: string, toId: string): Promise<FriendshipStatus> {
    const supabase = requireSupabase();
    const existing = await socialSupabase.getFriendshipStatus(fromId, toId);
    if (existing !== 'none') return existing;

    const { error } = await supabase.from('friendships').insert({
      id: newId('friend'),
      user_id: fromId,
      friend_id: toId,
      status: 'pending',
      requested_by: fromId,
    });
    throwIfError(error, 'friend request');
    return 'pending_out';
  },

  async acceptFriendRequest(userId: string, peerId: string): Promise<FriendshipStatus> {
    const supabase = requireSupabase();
    const { error } = await supabase
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('user_id', peerId)
      .eq('friend_id', userId)
      .eq('status', 'pending');
    throwIfError(error, 'accept friend');
    return socialSupabase.getFriendshipStatus(userId, peerId);
  },

  async removeFriend(userId: string, peerId: string): Promise<void> {
    const supabase = requireSupabase();
    const { data } = await supabase
      .from('friendships')
      .select('id, user_id, friend_id')
      .or(`user_id.eq.${userId},friend_id.eq.${userId}`);
    const ids = (data ?? [])
      .filter(
        (r) =>
          (r.user_id === userId && r.friend_id === peerId) ||
          (r.user_id === peerId && r.friend_id === userId),
      )
      .map((r) => r.id as string);
    if (ids.length > 0) await supabase.from('friendships').delete().in('id', ids);
  },

  async getFriendIds(userId: string): Promise<string[]> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('friendships')
      .select('user_id, friend_id')
      .eq('status', 'accepted')
      .or(`user_id.eq.${userId},friend_id.eq.${userId}`);
    throwIfError(error, 'friends list');
    return (data ?? []).map((r) =>
      r.user_id === userId ? (r.friend_id as string) : (r.user_id as string),
    );
  },

  async blockUser(blockerId: string, blockedId: string): Promise<void> {
    const supabase = requireSupabase();
    await supabase.from('user_blocks').upsert({ blocker_id: blockerId, blocked_id: blockedId });
  },

  async unblockUser(blockerId: string, blockedId: string): Promise<void> {
    const supabase = requireSupabase();
    await supabase.from('user_blocks').delete().eq('blocker_id', blockerId).eq('blocked_id', blockedId);
  },

  async isBlocked(blockerId: string, blockedId: string): Promise<boolean> {
    const supabase = requireSupabase();
    const { data } = await supabase
      .from('user_blocks')
      .select('blocker_id')
      .eq('blocker_id', blockerId)
      .eq('blocked_id', blockedId)
      .maybeSingle();
    return Boolean(data);
  },

  async isEitherBlocked(userId: string, peerId: string): Promise<boolean> {
    const supabase = requireSupabase();
    const { data } = await supabase
      .from('user_blocks')
      .select('blocker_id, blocked_id')
      .or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`);
    return (data ?? []).some(
      (r) =>
        (r.blocker_id === userId && r.blocked_id === peerId) ||
        (r.blocker_id === peerId && r.blocked_id === userId),
    );
  },

  async getBlockedIds(userId: string): Promise<string[]> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('user_blocks')
      .select('blocked_id')
      .eq('blocker_id', userId);
    throwIfError(error, 'blocked');
    return (data ?? []).map((r) => r.blocked_id as string);
  },

  async getInaccessiblePeerIds(userId: string): Promise<Set<string>> {
    const supabase = requireSupabase();
    const { data } = await supabase
      .from('user_blocks')
      .select('blocker_id, blocked_id')
      .or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`);
    const peers = new Set<string>();
    for (const r of data ?? []) {
      if (r.blocker_id === userId) peers.add(r.blocked_id as string);
      if (r.blocked_id === userId) peers.add(r.blocker_id as string);
    }
    return peers;
  },
};
