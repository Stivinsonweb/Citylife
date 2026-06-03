import {
  ChatConversation,
  ChatMessage,
  ChatParticipant,
  ChatType,
  SendMessageResult,
  User,
} from '@/types';
import { PublicUserProfile } from '@/services/userProfileService';
import { requireSupabase, newId, throwIfError, formatDbTimestamp } from '@/lib/supabaseHelpers';
import { formatColombianMessageTime } from '@/utils/colombianTime';
import { userProfileService } from '@/services/userProfileService';
import { friendsService } from '@/services/friendsService';
import { blockService } from '@/services/blockService';

interface ConvRow {
  id: string;
  type: ChatType;
  owner_user_id: string;
  peer_user_id: string;
  last_message_preview: string;
  last_message_at: string | null;
  unread_count: number;
  message_request_status: ChatConversation['messageRequestStatus'];
  message_request_initiator_id: string | null;
}

function rowToConversation(row: ConvRow, peer: ChatParticipant): ChatConversation {
  return {
    id: row.id,
    type: row.type,
    peerUserId: row.peer_user_id,
    ownerUserId: row.owner_user_id,
    participants: [peer],
    lastMessage: row.last_message_preview,
    lastTimestamp: row.last_message_at ? formatDbTimestamp(row.last_message_at) : 'Ahora',
    unread: row.unread_count,
    messageRequestStatus: row.message_request_status ?? 'none',
    messageRequestInitiatorId: row.message_request_initiator_id ?? undefined,
  };
}

async function peerParticipant(peerId: string): Promise<ChatParticipant> {
  const profile = await userProfileService.getProfile(peerId);
  return {
    id: peerId,
    name: profile?.name ?? 'Usuario',
    userType: profile?.userType ?? 'ciudadano',
    avatar: profile?.avatar,
  };
}

export const chatSupabase = {
  async getConversations(currentUserId: string): Promise<ChatConversation[]> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .eq('owner_user_id', currentUserId)
      .order('last_message_at', { ascending: false, nullsFirst: false });
    throwIfError(error, 'conversations');
    const rows = (data ?? []) as ConvRow[];
    return Promise.all(
      rows.map(async (r) => rowToConversation(r, await peerParticipant(r.peer_user_id))),
    );
  },

  async getConversation(conversationId: string): Promise<ChatConversation | null> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .eq('id', conversationId)
      .maybeSingle();
    throwIfError(error, 'conversation');
    if (!data) return null;
    const row = data as ConvRow;
    return rowToConversation(row, await peerParticipant(row.peer_user_id));
  },

  async getMessages(conversationId: string, currentUserId?: string): Promise<ChatMessage[]> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('messages')
      .select('id, conversation_id, sender_id, text, sent_at, is_message_request')
      .eq('conversation_id', conversationId)
      .order('sent_at', { ascending: true });
    throwIfError(error, 'messages');
    return (data ?? []).map((m) => ({
      id: m.id as string,
      conversationId: m.conversation_id as string,
      senderId: m.sender_id as string,
      text: m.text as string,
      timestamp: formatColombianMessageTime(new Date(m.sent_at as string)),
      isMessageRequest: Boolean(m.is_message_request),
    }));
  },

  async getOrCreateConversation(
    currentUser: User,
    peer: PublicUserProfile,
    type: ChatType,
  ): Promise<ChatConversation> {
    if (await blockService.isEitherBlocked(currentUser.id, peer.id)) {
      throw new Error('No puedes chatear con este usuario.');
    }

    const supabase = requireSupabase();
    const { data: existing } = await supabase
      .from('conversations')
      .select('*')
      .eq('owner_user_id', currentUser.id)
      .eq('peer_user_id', peer.id)
      .eq('type', type)
      .maybeSingle();

    if (existing) {
      return rowToConversation(existing as ConvRow, await peerParticipant(peer.id));
    }

    const friendship = await friendsService.getFriendshipStatus(currentUser.id, peer.id);
    const isFriend = friendship === 'friends';
    const isCommerce = type === 'ciudadano-comerciante';

    const id = newId('conv');
    const row: Partial<ConvRow> = {
      id,
      type,
      owner_user_id: currentUser.id,
      peer_user_id: peer.id,
      last_message_preview: '',
      unread_count: 0,
      message_request_status: isCommerce || isFriend ? 'accepted' : 'none',
    };

    const { error } = await supabase.from('conversations').insert(row);
    throwIfError(error, 'create conversation');
    return rowToConversation(row as ConvRow, await peerParticipant(peer.id));
  },

  async acceptMessageRequest(conversationId: string): Promise<ChatConversation | null> {
    const supabase = requireSupabase();
    const { error } = await supabase
      .from('conversations')
      .update({ message_request_status: 'accepted' })
      .eq('id', conversationId);
    throwIfError(error, 'accept request');
    return chatSupabase.getConversation(conversationId);
  },

  async sendMessage(
    conversationId: string,
    text: string,
    currentUserId: string,
    conversation: ChatConversation,
  ): Promise<SendMessageResult> {
    const supabase = requireSupabase();
    const msgId = newId('msg');
    const now = new Date().toISOString();

    const { error: msgErr } = await supabase.from('messages').insert({
      id: msgId,
      conversation_id: conversationId,
      sender_id: currentUserId,
      text,
      sent_at: now,
      is_message_request: conversation.messageRequestStatus === 'pending',
    });
    throwIfError(msgErr, 'send message');

    const { error: convErr } = await supabase
      .from('conversations')
      .update({
        last_message_preview: text,
        last_message_at: now,
        unread_count: 0,
        message_request_status: conversation.messageRequestStatus,
        message_request_initiator_id: conversation.messageRequestInitiatorId ?? null,
      })
      .eq('id', conversationId);
    throwIfError(convErr, 'update conversation');

    return {
      message: {
        id: msgId,
        conversationId,
        senderId: currentUserId,
        text,
        timestamp: formatColombianMessageTime(new Date(now)),
      },
    };
  },
};
