import { CitizenPost } from '@/types';

export function getReactionCount(post: CitizenPost): number {
  const fromReactions = post.reactions ? Object.keys(post.reactions).length : 0;
  return Math.max(fromReactions, post.likes.length);
}

export function getCommentCount(post: CitizenPost): number {
  return post.comments.length;
}
