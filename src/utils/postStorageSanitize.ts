import { CitizenPost } from '@/types';

const MAX_INLINE_IMAGE_CHARS = 48_000;

/** Solo URLs http(s) o data-URI muy pequeñas pueden guardarse en AsyncStorage. */
export function isStorableMediaUri(uri?: string | null): uri is string {
  if (!uri?.trim()) return false;
  const value = uri.trim();
  if (/^https?:\/\//i.test(value)) return true;
  if (value.startsWith('data:') && value.length <= MAX_INLINE_IMAGE_CHARS) return true;
  return false;
}

export function sanitizePostForStorage(post: CitizenPost): CitizenPost {
  return {
    ...post,
    image: isStorableMediaUri(post.image) ? post.image : undefined,
    authorAvatar: isStorableMediaUri(post.authorAvatar) ? post.authorAvatar : undefined,
  };
}

export function sanitizePostsForStorage(posts: CitizenPost[]): CitizenPost[] {
  return posts.map(sanitizePostForStorage);
}
