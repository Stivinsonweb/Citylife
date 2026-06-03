import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/constants';
import { blockService } from '@/services/blockService';
import { friendsService } from '@/services/friendsService';
import { userProfileService, PublicUserProfile } from '@/services/userProfileService';
import { withSupabase } from '@/services/withSupabase';
import { chatSupabase } from '@/services/supabase/chatSupabase';
import {
  ChatConversation,
  ChatMessage,
  ChatParticipant,
  ChatType,
  SendMessageResult,
  User,
} from '@/types';
import { formatColombianMessageTime } from '@/utils/colombianTime';

const EMPTY_CONVERSATIONS: ChatConversation[] = [];
const EMPTY_MESSAGES: Record<string, ChatMessage[]> = {};

function normalizeSenderId(senderId: string, currentUserId: string): string {
  if (senderId === 'me') return currentUserId;
  return senderId;
}

function participantFromProfile(profile: PublicUserProfile): ChatParticipant {
  return {
    id: profile.id,
    name: profile.name,
    userType: profile.userType ?? 'ciudadano',
    avatar: profile.avatar,
  };
}

async function enrichConversation(conversation: ChatConversation): Promise<ChatConversation> {
  const profile = await userProfileService.getProfile(conversation.peerUserId);
  if (!profile) return conversation;

  return {
    ...conversation,
    participants: conversation.participants.map((p) =>
      p.id === conversation.peerUserId
        ? { ...p, name: profile.name, avatar: profile.avatar ?? p.avatar, userType: profile.userType ?? p.userType }
        : p,
    ),
  };
}

async function readConversationsLocal(): Promise<ChatConversation[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.CHAT_CONVERSATIONS);
  if (raw) {
    const parsed = JSON.parse(raw) as ChatConversation[];
    return parsed.map((c) => ({
      ...c,
      peerUserId: c.peerUserId ?? c.participants[0]?.id ?? '',
      messageRequestStatus: c.messageRequestStatus ?? (c.type === 'ciudadano-comerciante' ? 'none' : 'accepted'),
    }));
  }
  await AsyncStorage.setItem(STORAGE_KEYS.CHAT_CONVERSATIONS, JSON.stringify(EMPTY_CONVERSATIONS));
  await AsyncStorage.setItem(STORAGE_KEYS.CHAT_MESSAGES, JSON.stringify(EMPTY_MESSAGES));
  return EMPTY_CONVERSATIONS;
}

async function writeConversationsLocal(conversations: ChatConversation[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.CHAT_CONVERSATIONS, JSON.stringify(conversations));
}

async function readAllMessagesLocal(): Promise<Record<string, ChatMessage[]>> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.CHAT_MESSAGES);
  return raw ? (JSON.parse(raw) as Record<string, ChatMessage[]>) : { ...EMPTY_MESSAGES };
}

async function writeAllMessagesLocal(all: Record<string, ChatMessage[]>): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.CHAT_MESSAGES, JSON.stringify(all));
}

async function applyMessageRequestRules(
  conversation: ChatConversation,
  currentUserId: string,
): Promise<ChatConversation> {
  const friendship = await friendsService.getFriendshipStatus(currentUserId, conversation.peerUserId);
  const isFriend = friendship === 'friends';
  const isCommerce = conversation.type === 'ciudadano-comerciante';
  let updatedConversation = { ...conversation };

  if (!isCommerce && !isFriend) {
    const status = conversation.messageRequestStatus ?? 'none';
    const messages = await chatService.getMessages(conversation.id, currentUserId);
    const myMessages = messages.filter((m) => m.senderId === currentUserId);

    if (status === 'none' && myMessages.length === 0) {
      updatedConversation = {
        ...updatedConversation,
        messageRequestStatus: 'pending',
        messageRequestInitiatorId: currentUserId,
      };
    } else if (status === 'pending' && conversation.messageRequestInitiatorId !== currentUserId) {
      updatedConversation = { ...updatedConversation, messageRequestStatus: 'accepted' };
    }
  }

  return updatedConversation;
}

async function sendMessageLocal(
  conversationId: string,
  text: string,
  currentUserId: string,
): Promise<SendMessageResult> {
  const convs = await readConversationsLocal();
  const idx = convs.findIndex((c) => c.id === conversationId);
  if (idx === -1) return { error: 'Conversación no encontrada.' };

  const conversation = convs[idx];
  const permission = await chatService.canSendMessage(conversation, currentUserId);
  if (!permission.allowed) {
    return { error: permission.reason ?? 'No puedes enviar mensajes.', blocked: true };
  }

  const updatedConversation = await applyMessageRequestRules(conversation, currentUserId);
  const friendship = await friendsService.getFriendshipStatus(currentUserId, conversation.peerUserId);
  const isFriend = friendship === 'friends';
  const isCommerce = conversation.type === 'ciudadano-comerciante';

  const msg: ChatMessage = {
    id: Date.now().toString(),
    conversationId,
    senderId: currentUserId,
    text,
    timestamp: formatColombianMessageTime(),
    isMessageRequest:
      !isCommerce &&
      !isFriend &&
      updatedConversation.messageRequestStatus === 'pending' &&
      updatedConversation.messageRequestInitiatorId === currentUserId,
  };

  const all = await readAllMessagesLocal();
  all[conversationId] = [...(all[conversationId] ?? []), msg];
  await writeAllMessagesLocal(all);

  convs[idx] = {
    ...updatedConversation,
    lastMessage: text,
    lastTimestamp: formatColombianMessageTime(),
    unread: 0,
  };
  await writeConversationsLocal(convs);

  return { message: msg };
}

export const chatService = {
  async getConversations(currentUserId: string): Promise<ChatConversation[]> {
    return withSupabase(
      async () => {
        const inaccessible = await blockService.getInaccessiblePeerIds(currentUserId);
        const convs = await readConversationsLocal();
        const filtered = convs.filter(
          (c) =>
            (c.ownerUserId === currentUserId || !c.ownerUserId) && !inaccessible.has(c.peerUserId),
        );
        return Promise.all(filtered.map(enrichConversation));
      },
      async () => {
        const inaccessible = await blockService.getInaccessiblePeerIds(currentUserId);
        const convs = await chatSupabase.getConversations(currentUserId);
        return Promise.all(
          convs.filter((c) => !inaccessible.has(c.peerUserId)).map(enrichConversation),
        );
      },
    );
  },

  async getConversation(conversationId: string): Promise<ChatConversation | null> {
    return withSupabase(
      async () => {
        const convs = await readConversationsLocal();
        const found = convs.find((c) => c.id === conversationId) ?? null;
        return found ? enrichConversation(found) : null;
      },
      () => chatSupabase.getConversation(conversationId),
    );
  },

  async getMessages(conversationId: string, currentUserId?: string): Promise<ChatMessage[]> {
    return withSupabase(
      async () => {
        const all = await readAllMessagesLocal();
        const messages = all[conversationId] ?? [];
        if (!currentUserId) return messages;
        return messages.map((m) => ({
          ...m,
          senderId: normalizeSenderId(m.senderId, currentUserId),
        }));
      },
      () => chatSupabase.getMessages(conversationId, currentUserId),
    );
  },

  async getOrCreateConversation(
    currentUser: User,
    peer: PublicUserProfile,
    type: ChatType,
  ): Promise<ChatConversation> {
    return withSupabase(
      async () => {
        if (await blockService.isEitherBlocked(currentUser.id, peer.id)) {
          throw new Error('No puedes chatear con este usuario.');
        }

        const convs = await readConversationsLocal();
        const existing = convs.find(
          (c) =>
            c.peerUserId === peer.id &&
            c.type === type &&
            (c.ownerUserId === currentUser.id || !c.ownerUserId),
        );
        if (existing) return existing;

        const friendship = await friendsService.getFriendshipStatus(currentUser.id, peer.id);
        const isFriend = friendship === 'friends';
        const isCommerce = type === 'ciudadano-comerciante';

        const conversation: ChatConversation = {
          id: `conv-${Date.now()}`,
          type,
          peerUserId: peer.id,
          ownerUserId: currentUser.id,
          participants: [participantFromProfile(peer)],
          lastMessage: '',
          lastTimestamp: 'Ahora',
          unread: 0,
          messageRequestStatus: isCommerce || isFriend ? 'accepted' : 'none',
        };

        convs.unshift(conversation);
        await writeConversationsLocal(convs);
        return conversation;
      },
      () => chatSupabase.getOrCreateConversation(currentUser, peer, type),
    );
  },

  async acceptMessageRequest(conversationId: string): Promise<ChatConversation | null> {
    return withSupabase(
      async () => {
        const convs = await readConversationsLocal();
        const idx = convs.findIndex((c) => c.id === conversationId);
        if (idx === -1) return null;
        convs[idx] = { ...convs[idx], messageRequestStatus: 'accepted' };
        await writeConversationsLocal(convs);
        return convs[idx];
      },
      () => chatSupabase.acceptMessageRequest(conversationId),
    );
  },

  async canSendMessage(
    conversation: ChatConversation,
    currentUserId: string,
  ): Promise<{ allowed: boolean; reason?: string }> {
    if (await blockService.isEitherBlocked(currentUserId, conversation.peerUserId)) {
      return { allowed: false, reason: 'No puedes enviar mensajes a este usuario.' };
    }

    if (conversation.type === 'ciudadano-comerciante') {
      return { allowed: true };
    }

    const friendship = await friendsService.getFriendshipStatus(currentUserId, conversation.peerUserId);
    if (friendship === 'friends') return { allowed: true };

    const status = conversation.messageRequestStatus ?? 'none';
    if (status === 'accepted') return { allowed: true };

    const messages = await chatService.getMessages(conversation.id, currentUserId);
    const myMessages = messages.filter((m) => m.senderId === currentUserId);

    if (status === 'none') {
      return { allowed: true };
    }

    if (status === 'pending') {
      const initiator = conversation.messageRequestInitiatorId;
      if (initiator === currentUserId) {
        return myMessages.length < 1
          ? { allowed: true }
          : { allowed: false, reason: 'Espera a que acepte tu solicitud o responda.' };
      }
      return { allowed: true };
    }

    if (status === 'declined') {
      return { allowed: false, reason: 'La solicitud de mensaje fue rechazada.' };
    }

    return { allowed: true };
  },

  async sendMessage(
    conversationId: string,
    text: string,
    currentUserId: string,
  ): Promise<SendMessageResult> {
    return withSupabase(
      () => sendMessageLocal(conversationId, text, currentUserId),
      async () => {
        const conversation = await chatSupabase.getConversation(conversationId);
        if (!conversation) return { error: 'Conversación no encontrada.' };

        const permission = await chatService.canSendMessage(conversation, currentUserId);
        if (!permission.allowed) {
          return { error: permission.reason ?? 'No puedes enviar mensajes.', blocked: true };
        }

        const updatedConversation = await applyMessageRequestRules(conversation, currentUserId);
        return chatSupabase.sendMessage(conversationId, text, currentUserId, updatedConversation);
      },
    );
  },
};
