import { STORAGE_KEYS } from '@/constants';
import { CitizenPost, CreatePostPayload, PostComment } from '@/types';
import { storageService } from '@/services/storageService';
import { formatColombianPostTimestamp, nowColombiaIso } from '@/utils/colombianTime';
import { withSupabase, withSupabaseWrite } from '@/services/withSupabase';
import { supabaseEnabled } from '@/lib/supabaseHelpers';
import { sanitizePostForStorage, sanitizePostsForStorage } from '@/utils/postStorageSanitize';
import { postsSupabase } from '@/services/supabase/postsSupabase';
import { postImageService } from '@/services/postImageService';

async function getHiddenIds(userId: string): Promise<string[]> {
  const map = await storageService.getItem<Record<string, string[]>>(STORAGE_KEYS.HIDDEN_POSTS);
  return map?.[userId] ?? [];
}

async function saveHiddenIds(userId: string, ids: string[]): Promise<void> {
  const map = (await storageService.getItem<Record<string, string[]>>(STORAGE_KEYS.HIDDEN_POSTS)) ?? {};
  map[userId] = ids;
  await storageService.setItem(STORAGE_KEYS.HIDDEN_POSTS, map);
}

async function readAllPosts(): Promise<CitizenPost[]> {
  const saved = await storageService.getItem<CitizenPost[]>(STORAGE_KEYS.CITIZEN_POSTS);
  const posts = (saved ?? []).map((p) =>
    sanitizePostForStorage({
      ...p,
      type: p.type ?? (p.image ? 'image' : 'text'),
      reactions: p.reactions ?? {},
    }),
  );
  if (saved?.length && !supabaseEnabled()) {
    const before = JSON.stringify(saved).length;
    const after = JSON.stringify(posts).length;
    if (after < before * 0.85) {
      try {
        await storageService.setItem(STORAGE_KEYS.CITIZEN_POSTS, posts);
      } catch {
        /* quota llena; se sigue con posts ya saneados en memoria */
      }
    }
  }
  return posts;
}

export const postsService = {
  async getAll(userId?: string): Promise<CitizenPost[]> {
    return withSupabase(
      async () => {
        const posts = await readAllPosts();
        if (!userId) return posts;
        const hidden = await getHiddenIds(userId);
        return posts.filter((p) => !hidden.includes(p.id));
      },
      () => postsSupabase.getAll(userId),
    );
  },

  async getByAuthor(authorId: string): Promise<CitizenPost[]> {
    return withSupabase(
      async () => (await readAllPosts()).filter((p) => p.authorId === authorId),
      () => postsSupabase.getByAuthor(authorId),
    );
  },

  async saveAll(posts: CitizenPost[]): Promise<void> {
    await storageService.setItem(STORAGE_KEYS.CITIZEN_POSTS, posts);
  },

  async createPost(data: CreatePostPayload): Promise<CitizenPost[]> {
    const prepared: CreatePostPayload = {
      ...data,
      image: data.image ? await postImageService.prepareForPost(data.image, data.authorId) : undefined,
    };
    return withSupabaseWrite(
      () => createPostLocal(prepared),
      () => postsSupabase.createPost(prepared),
    );
  },

  async createPostFromEvent(
    event: {
      id: string;
      title: string;
      description: string;
      location: string;
      date: string;
      time: string;
      image: string;
    },
    user: { id: string; name: string; avatar?: string; city: string },
  ): Promise<CitizenPost[]> {
    return withSupabase(
      () => createPostFromEventLocal(event, user),
      () => postsSupabase.createPostFromEvent(event, user),
    );
  },

  async toggleLike(postId: string, userId: string): Promise<CitizenPost[]> {
    return this.setReaction(postId, userId, '👍');
  },

  async setReaction(postId: string, userId: string, emoji: string): Promise<CitizenPost[]> {
    return withSupabase(
      () => setReactionLocal(postId, userId, emoji),
      () => postsSupabase.setReaction(postId, userId, emoji),
    );
  },

  async votePoll(postId: string, optionId: string, userId: string): Promise<CitizenPost[]> {
    return withSupabase(
      () => votePollLocal(postId, optionId, userId),
      () => postsSupabase.votePoll(postId, optionId, userId),
    );
  },

  async addComment(postId: string, comment: Omit<PostComment, 'id'>, userId: string): Promise<CitizenPost[]> {
    return withSupabase(
      () => addCommentLocal(postId, comment, userId),
      () => postsSupabase.addComment(postId, comment, userId),
    );
  },

  async reportPost(postId: string, userId: string): Promise<CitizenPost[]> {
    return withSupabase(
      () => reportPostLocal(postId, userId),
      () => postsSupabase.reportPost(postId, userId),
    );
  },

  async hidePost(postId: string, userId: string): Promise<CitizenPost[]> {
    return withSupabase(
      () => hidePostLocal(postId, userId),
      () => postsSupabase.hidePost(postId, userId),
    );
  },

  async unhidePost(postId: string, userId: string): Promise<CitizenPost[]> {
    return withSupabase(
      async () => {
        const hidden = await getHiddenIds(userId);
        await saveHiddenIds(
          userId,
          hidden.filter((id) => id !== postId),
        );
        return getAllLocal(userId);
      },
      () => postsSupabase.unhidePost(postId, userId),
    );
  },

  async getPostById(postId: string): Promise<CitizenPost | null> {
    return withSupabase(
      async () => (await readAllPosts()).find((p) => p.id === postId) ?? null,
      () => postsSupabase.getById(postId),
    );
  },

  async repostPost(
    user: { id: string; name: string; avatar?: string; city: string },
    originalPostId: string,
    caption = '',
  ): Promise<{ feed: CitizenPost[]; created: boolean }> {
    return withSupabase(
      () => repostPostLocal(user, originalPostId, caption),
      () => postsSupabase.repostPost(user, originalPostId, caption),
    );
  },

  async deletePost(postId: string, userId: string): Promise<CitizenPost[]> {
    return withSupabase(
      () => deletePostLocal(postId, userId),
      () => postsSupabase.deletePost(postId, userId),
    );
  },
};

async function saveAllPosts(posts: CitizenPost[]): Promise<void> {
  const sanitized = sanitizePostsForStorage(posts);
  try {
    await storageService.setItem(STORAGE_KEYS.CITIZEN_POSTS, sanitized);
    return;
  } catch (error) {
    const trimmed = sanitized.slice(0, 40);
    try {
      await storageService.setItem(STORAGE_KEYS.CITIZEN_POSTS, trimmed);
      return;
    } catch {
      const message = error instanceof Error ? error.message : '';
      throw new Error(
        message.includes('máximo') || message.includes('quota') || message.includes('Storage')
          ? 'El almacenamiento del navegador está lleno. Publica con Supabase conectado o borra datos del sitio en el navegador.'
          : 'No se pudo guardar la publicación localmente.',
      );
    }
  }
}

async function getAllLocal(userId?: string): Promise<CitizenPost[]> {
  const posts = await readAllPosts();
  if (!userId) return posts;
  const hidden = await getHiddenIds(userId);
  return posts.filter((p) => !hidden.includes(p.id));
}

async function createPostLocal(data: CreatePostPayload): Promise<CitizenPost[]> {
  const posts = await readAllPosts();

  if (data.type === 'image' && data.image) {
    const probe = sanitizePostForStorage({
      id: 'probe',
      authorId: data.authorId,
      authorName: data.authorName,
      authorCity: data.authorCity,
      type: 'image',
      content: data.content,
      image: data.image,
      timestamp: '',
      createdAt: '',
      likes: [],
      comments: [],
      reports: 0,
    });
    if (!probe.image) {
      throw new Error(
        'La imagen es demasiado grande para guardar sin Supabase. Usa una foto del Chocó, recorta la imagen o configura el bucket post-images.',
      );
    }
  }

  const newPost: CitizenPost = sanitizePostForStorage({
      id: Date.now().toString(),
      authorId: data.authorId,
      authorName: data.authorName,
      authorAvatar: data.authorAvatar,
      authorCity: data.authorCity,
      type: data.type,
      content: data.content,
      image: data.image,
      poll:
        data.type === 'poll' && data.pollQuestion && data.pollOptions
          ? {
              question: data.pollQuestion,
              options: data.pollOptions
                .filter((o) => o.trim())
                .map((text, i) => ({ id: `opt-${i}`, text: text.trim(), votes: [] })),
            }
          : undefined,
      timestamp: formatColombianPostTimestamp(),
      createdAt: nowColombiaIso(),
      likes: [],
      reactions: {},
      comments: [],
      reports: 0,
    });
  const updated = [newPost, ...posts];
  await saveAllPosts(updated);
  return getAllLocal(data.authorId);
}

async function createPostFromEventLocal(
    event: {
      id: string;
      title: string;
      description: string;
      location: string;
      date: string;
      time: string;
      image: string;
    },
  user: { id: string; name: string; avatar?: string; city: string },
): Promise<CitizenPost[]> {
  const posts = await readAllPosts();
  if (posts.some((p) => p.id === event.id)) {
    return getAllLocal(user.id);
  }

    const content = `📅 ${event.title}\n\n${event.description}\n\n📍 ${event.location}\n🗓 ${event.date} · ${event.time}`;

    const newPost: CitizenPost = {
      id: event.id,
      authorId: user.id,
      authorName: user.name,
      authorAvatar: user.avatar,
      authorCity: user.city,
      type: 'image',
      content,
      image: event.image,
      timestamp: formatColombianPostTimestamp(),
      createdAt: nowColombiaIso(),
      likes: [],
      reactions: {},
      comments: [],
      reports: 0,
    };

  const updated = [newPost, ...posts];
  await saveAllPosts(updated);
  return getAllLocal(user.id);
}

async function setReactionLocal(postId: string, userId: string, emoji: string): Promise<CitizenPost[]> {
  const posts = await readAllPosts();
    const updated = posts.map((post) => {
      if (post.id !== postId) return post;
      const reactions = { ...(post.reactions ?? {}) };
      const current = reactions[userId];
      if (current === emoji) {
        delete reactions[userId];
        return {
          ...post,
          reactions,
          likes: post.likes.filter((id) => id !== userId),
        };
      }
      reactions[userId] = emoji;
      return {
        ...post,
        reactions,
        likes: post.likes.includes(userId) ? post.likes : [...post.likes, userId],
      };
    });
  await saveAllPosts(updated);
  return getAllLocal(userId);
}

async function votePollLocal(postId: string, optionId: string, userId: string): Promise<CitizenPost[]> {
  const posts = await readAllPosts();
    const updated = posts.map((post) => {
      if (post.id !== postId || !post.poll) return post;
      const options = post.poll.options.map((opt) => {
        const withoutUser = opt.votes.filter((id) => id !== userId);
        if (opt.id === optionId) {
          return { ...opt, votes: [...withoutUser, userId] };
        }
        return { ...opt, votes: withoutUser };
      });
      return { ...post, poll: { ...post.poll, options } };
    });
  await saveAllPosts(updated);
  return getAllLocal(userId);
}

async function addCommentLocal(
  postId: string,
  comment: Omit<PostComment, 'id'>,
  userId: string,
): Promise<CitizenPost[]> {
  const posts = await readAllPosts();
    const updated = posts.map((post) => {
      if (post.id !== postId) return post;
      return {
        ...post,
        comments: [...post.comments, { ...comment, id: `${postId}-${Date.now()}` }],
      };
    });
  await saveAllPosts(updated);
  return getAllLocal(userId);
}

async function reportPostLocal(postId: string, userId: string): Promise<CitizenPost[]> {
  const posts = await readAllPosts();
    const updated = posts.map((post) => {
      if (post.id !== postId) return post;
      const reporters = post.reportedBy ?? [];
      if (reporters.includes(userId)) return post;
      return { ...post, reports: post.reports + 1, reportedBy: [...reporters, userId] };
    });
  await saveAllPosts(updated);
  return getAllLocal(userId);
}

async function hidePostLocal(postId: string, userId: string): Promise<CitizenPost[]> {
  const hidden = await getHiddenIds(userId);
  if (!hidden.includes(postId)) {
    await saveHiddenIds(userId, [...hidden, postId]);
  }
  return getAllLocal(userId);
}

async function repostPostLocal(
  user: { id: string; name: string; avatar?: string; city: string },
  originalPostId: string,
  caption = '',
): Promise<{ feed: CitizenPost[]; created: boolean }> {
  const posts = await readAllPosts();
    const original = posts.find((p) => p.id === originalPostId);
  if (!original) return { feed: await getAllLocal(user.id), created: false };

    const sourcePostId = original.repostOf?.postId ?? original.id;
    const alreadyReposted = posts.some(
      (p) => p.authorId === user.id && p.repostOf?.postId === sourcePostId,
    );
  if (alreadyReposted) return { feed: await getAllLocal(user.id), created: false };

    const source = original.repostOf ?? {
      postId: original.id,
      authorId: original.authorId,
      authorName: original.authorName,
      authorCity: original.authorCity,
      type: original.type === 'poll' ? 'text' : original.type,
      content: original.type === 'poll' && original.poll ? original.poll.question : original.content,
      image: original.image,
    };

    const newPost: CitizenPost = {
      id: `repost-${Date.now()}`,
      authorId: user.id,
      authorName: user.name,
      authorAvatar: user.avatar,
      authorCity: user.city,
      type: 'text',
      content: caption.trim(),
      repostOf: source,
      timestamp: formatColombianPostTimestamp(),
      createdAt: nowColombiaIso(),
      likes: [],
      comments: [],
      reports: 0,
    };

  const updated = [newPost, ...posts];
  await saveAllPosts(updated);
  return { feed: await getAllLocal(user.id), created: true };
}

async function deletePostLocal(postId: string, userId: string): Promise<CitizenPost[]> {
  const posts = await readAllPosts();
  const post = posts.find((p) => p.id === postId);
  if (!post || post.authorId !== userId) return getAllLocal(userId);
  const updated = posts.filter((p) => p.id !== postId);
  await saveAllPosts(updated);
  return getAllLocal(userId);
}
