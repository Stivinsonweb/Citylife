import { router, Href } from 'expo-router';
import { chatService } from '@/services/chatService';
import { PublicUserProfile } from '@/services/userProfileService';
import { ChatType, User } from '@/types';

export function openChat(conversationId: string): void {
  router.push(`/(modules)/chat/${conversationId}` as Href);
}

export async function openChatWithUser(
  currentUser: User,
  peer: PublicUserProfile,
  type: ChatType = 'ciudadano-ciudadano',
): Promise<void> {
  const conversation = await chatService.getOrCreateConversation(currentUser, peer, type);
  openChat(conversation.id);
}

export function openChatWithMerchant(currentUser: User, peer: PublicUserProfile): Promise<void> {
  return openChatWithUser(currentUser, peer, 'ciudadano-comerciante');
}
