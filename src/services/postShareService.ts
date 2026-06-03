import { CitizenPost, User } from '@/types';
import { chatService } from '@/services/chatService';
import { userProfileService } from '@/services/userProfileService';

function postPreviewText(post: CitizenPost): string {
  if (post.repostOf?.content) return post.repostOf.content;
  if (post.type === 'poll' && post.poll) return post.poll.question;
  return post.content;
}

function postAuthorName(post: CitizenPost): string {
  return post.repostOf?.authorName ?? post.authorName;
}

export const postShareService = {
  async sharePostToFriend(
    currentUser: User,
    friendId: string,
    post: CitizenPost,
  ): Promise<{ ok: boolean; error?: string }> {
    const profile = await userProfileService.getProfile(friendId);
    if (!profile) return { ok: false, error: 'No se encontró al amigo.' };

    try {
      const conversation = await chatService.getOrCreateConversation(currentUser, profile);
      const preview = postPreviewText(post).trim();
      const author = postAuthorName(post);
      const snippet = preview.length > 220 ? `${preview.slice(0, 220)}…` : preview;
      const text = `📎 ${currentUser.name} compartió una publicación de ${author}:\n"${snippet}"`;

      const result = await chatService.sendMessage(conversation.id, text, currentUser.id);
      if (result.error) return { ok: false, error: result.error };
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'No se pudo enviar la publicación.',
      };
    }
  },
};
