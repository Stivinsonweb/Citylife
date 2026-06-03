import {
  CitizenPost,
  CreatePostPayload,
  PostComment,
  PostType,
  RepostReference,
} from '@/types';
import { requireSupabase, newId, throwIfError, formatDbTimestamp } from '@/lib/supabaseHelpers';
import { nowColombiaIso } from '@/utils/colombianTime';

interface PostRow {
  id: string;
  author_id: string;
  type: PostType;
  content: string;
  image_url: string | null;
  repost_of_post_id: string | null;
  repost_snapshot: RepostReference | null;
  reports_count: number;
  created_at: string;
}

interface UserMini {
  id: string;
  name: string;
  avatar_url: string | null;
  city: string;
}

interface ReactionRow {
  post_id: string;
  user_id: string;
  emoji: string;
}

interface CommentRow {
  id: string;
  post_id: string;
  author_id: string;
  parent_id: string | null;
  text: string;
  created_at: string;
}

interface PollRow {
  post_id: string;
  question: string;
}

interface PollOptionRow {
  id: string;
  post_id: string;
  text: string;
  sort_order: number;
}

interface PollVoteRow {
  post_id: string;
  option_id: string;
  user_id: string;
}

async function getHiddenIds(userId: string): Promise<Set<string>> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('user_hidden_posts')
    .select('post_id')
    .eq('user_id', userId);
  throwIfError(error, 'hidden posts');
  return new Set((data ?? []).map((r) => r.post_id as string));
}

async function loadPostBundle(userId?: string): Promise<CitizenPost[]> {
  const supabase = requireSupabase();
  const hidden = userId ? await getHiddenIds(userId) : new Set<string>();

  const { data: posts, error } = await supabase
    .from('posts')
    .select(
      'id, author_id, type, content, image_url, repost_of_post_id, repost_snapshot, reports_count, created_at',
    )
    .order('created_at', { ascending: false });
  throwIfError(error, 'posts');

  const rows = (posts ?? []) as PostRow[];
  if (rows.length === 0) return [];

  const ids = rows.map((p) => p.id);
  const authorIds = [...new Set(rows.map((p) => p.author_id))];

  const { data: authors } = await supabase
    .from('users')
    .select('id, name, avatar_url, city')
    .in('id', authorIds);
  const authorMap = new Map((authors as UserMini[] | null)?.map((u) => [u.id, u]) ?? []);

  const [reactionsRes, commentsRes, pollsRes, optionsRes, votesRes, reportsRes] = await Promise.all([
    supabase.from('post_reactions').select('post_id, user_id, emoji').in('post_id', ids),
    supabase
      .from('post_comments')
      .select('id, post_id, author_id, parent_id, text, created_at')
      .in('post_id', ids)
      .order('created_at', { ascending: true }),
    supabase.from('polls').select('post_id, question').in('post_id', ids),
    supabase.from('poll_options').select('id, post_id, text, sort_order').in('post_id', ids),
    supabase.from('poll_votes').select('post_id, option_id, user_id').in('post_id', ids),
    userId
      ? supabase.from('post_reports').select('post_id').in('post_id', ids).eq('reporter_id', userId)
      : Promise.resolve({ data: [], error: null }),
  ]);

  throwIfError(reactionsRes.error, 'reactions');
  throwIfError(commentsRes.error, 'comments');

  const reactionsByPost = new Map<string, Record<string, string>>();
  for (const r of (reactionsRes.data ?? []) as ReactionRow[]) {
    const map = reactionsByPost.get(r.post_id) ?? {};
    map[r.user_id] = r.emoji;
    reactionsByPost.set(r.post_id, map);
  }

  const commentAuthors = new Set(
    ((commentsRes.data ?? []) as CommentRow[]).map((c) => c.author_id),
  );
  const missingAuthors = [...commentAuthors].filter((id) => !authorMap.has(id));
  if (missingAuthors.length > 0) {
    const { data: extraAuthors } = await supabase
      .from('users')
      .select('id, name, avatar_url, city')
      .in('id', missingAuthors);
    for (const u of (extraAuthors as UserMini[]) ?? []) authorMap.set(u.id, u);
  }

  const commentsByPost = new Map<string, PostComment[]>();
  for (const c of (commentsRes.data ?? []) as CommentRow[]) {
    const author = authorMap.get(c.author_id);
    const list = commentsByPost.get(c.post_id) ?? [];
    list.push({
      id: c.id,
      authorId: c.author_id,
      authorName: author?.name ?? 'Usuario',
      authorAvatar: author?.avatar_url ?? undefined,
      text: c.text,
      timestamp: formatDbTimestamp(c.created_at),
      parentId: c.parent_id ?? undefined,
    });
    commentsByPost.set(c.post_id, list);
  }

  const pollByPost = new Map((pollsRes.data as PollRow[] | null)?.map((p) => [p.post_id, p]) ?? []);
  const optionsByPost = new Map<string, PollOptionRow[]>();
  for (const o of (optionsRes.data ?? []) as PollOptionRow[]) {
    const list = optionsByPost.get(o.post_id) ?? [];
    list.push(o);
    optionsByPost.set(o.post_id, list);
  }
  const votes = (votesRes.data ?? []) as PollVoteRow[];
  const reportedByUser = new Set((reportsRes.data ?? []).map((r) => r.post_id as string));

  return rows
    .filter((p) => !hidden.has(p.id))
    .map((p) => {
      const reactions = reactionsByPost.get(p.id) ?? {};
      const likes = Object.keys(reactions);
      const pollMeta = pollByPost.get(p.id);
      let poll: CitizenPost['poll'];
      if (pollMeta) {
        const opts = (optionsByPost.get(p.id) ?? []).sort((a, b) => a.sort_order - b.sort_order);
        poll = {
          question: pollMeta.question,
          options: opts.map((o) => ({
            id: o.id,
            text: o.text,
            votes: votes.filter((v) => v.option_id === o.id).map((v) => v.user_id),
          })),
        };
      }

      const author = authorMap.get(p.author_id);
      return {
        id: p.id,
        authorId: p.author_id,
        authorName: author?.name ?? 'Usuario',
        authorAvatar: author?.avatar_url ?? undefined,
        authorCity: author?.city ?? 'Quibdó',
        type: p.type,
        content: p.content,
        image: p.image_url ?? undefined,
        repostOf: p.repost_snapshot ?? undefined,
        poll,
        timestamp: formatDbTimestamp(p.created_at),
        createdAt: p.created_at,
        likes,
        reactions,
        comments: commentsByPost.get(p.id) ?? [],
        reports: p.reports_count,
        reportedBy: reportedByUser.has(p.id) ? [userId!] : undefined,
      } satisfies CitizenPost;
    });
}

export const postsSupabase = {
  getAll: loadPostBundle,

  async getByAuthor(authorId: string): Promise<CitizenPost[]> {
    const all = await loadPostBundle();
    return all.filter((p) => p.authorId === authorId);
  },

  async getById(postId: string, userId?: string): Promise<CitizenPost | null> {
    const all = await loadPostBundle(userId);
    return all.find((p) => p.id === postId) ?? null;
  },

  async createPost(data: CreatePostPayload): Promise<CitizenPost[]> {
    const supabase = requireSupabase();
    const id = newId('post');
    const createdAt = nowColombiaIso();

    const { error } = await supabase.from('posts').insert({
      id,
      author_id: data.authorId,
      type: data.type,
      content: data.content,
      image_url: data.image ?? null,
      created_at: createdAt,
    });
    throwIfError(error, 'create post');

    if (data.type === 'poll' && data.pollQuestion && data.pollOptions) {
      await supabase.from('polls').insert({ post_id: id, question: data.pollQuestion });
      const options = data.pollOptions
        .filter((t) => t.trim())
        .map((text, i) => ({ id: newId('opt'), post_id: id, text: text.trim(), sort_order: i }));
      if (options.length > 0) {
        const { error: optErr } = await supabase.from('poll_options').insert(options);
        throwIfError(optErr, 'poll options');
      }
    }

    return loadPostBundle(data.authorId);
  },

  async setReaction(postId: string, userId: string, emoji: string): Promise<CitizenPost[]> {
    const supabase = requireSupabase();
    const { data: existing } = await supabase
      .from('post_reactions')
      .select('emoji')
      .eq('post_id', postId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing?.emoji === emoji) {
      await supabase.from('post_reactions').delete().eq('post_id', postId).eq('user_id', userId);
    } else {
      const { error } = await supabase.from('post_reactions').upsert(
        { post_id: postId, user_id: userId, emoji, reacted_at: nowColombiaIso() },
        { onConflict: 'post_id,user_id' },
      );
      throwIfError(error, 'reaction');
    }
    return loadPostBundle(userId);
  },

  async votePoll(postId: string, optionId: string, userId: string): Promise<CitizenPost[]> {
    const supabase = requireSupabase();
    await supabase.from('poll_votes').delete().eq('post_id', postId).eq('user_id', userId);
    const { error } = await supabase.from('poll_votes').insert({
      post_id: postId,
      option_id: optionId,
      user_id: userId,
    });
    throwIfError(error, 'poll vote');
    return loadPostBundle(userId);
  },

  async addComment(
    postId: string,
    comment: Omit<PostComment, 'id'>,
    userId: string,
  ): Promise<CitizenPost[]> {
    const supabase = requireSupabase();
    const { error } = await supabase.from('post_comments').insert({
      id: newId('comment'),
      post_id: postId,
      author_id: comment.authorId,
      parent_id: comment.parentId ?? null,
      text: comment.text,
    });
    throwIfError(error, 'comment');
    return loadPostBundle(userId);
  },

  async reportPost(postId: string, userId: string): Promise<CitizenPost[]> {
    const supabase = requireSupabase();
    const { error } = await supabase.from('post_reports').upsert(
      { post_id: postId, reporter_id: userId },
      { onConflict: 'post_id,reporter_id', ignoreDuplicates: true },
    );
    throwIfError(error, 'report');
    const { count } = await supabase
      .from('post_reports')
      .select('*', { count: 'exact', head: true })
      .eq('post_id', postId);
    await supabase.from('posts').update({ reports_count: count ?? 0 }).eq('id', postId);
    return loadPostBundle(userId);
  },

  async hidePost(postId: string, userId: string): Promise<CitizenPost[]> {
    const supabase = requireSupabase();
    await supabase.from('user_hidden_posts').upsert({ user_id: userId, post_id: postId });
    return loadPostBundle(userId);
  },

  async unhidePost(postId: string, userId: string): Promise<CitizenPost[]> {
    const supabase = requireSupabase();
    await supabase.from('user_hidden_posts').delete().eq('user_id', userId).eq('post_id', postId);
    return loadPostBundle(userId);
  },

  async repostPost(
    user: { id: string; name: string; avatar?: string; city: string },
    originalPostId: string,
    caption = '',
  ): Promise<{ feed: CitizenPost[]; created: boolean }> {
    const original = await postsSupabase.getById(originalPostId);
    if (!original) return { feed: await loadPostBundle(user.id), created: false };

    const sourcePostId = original.repostOf?.postId ?? original.id;
    const all = await loadPostBundle(user.id);
    if (all.some((p) => p.authorId === user.id && p.repostOf?.postId === sourcePostId)) {
      return { feed: all, created: false };
    }

    const source: RepostReference = original.repostOf ?? {
      postId: original.id,
      authorId: original.authorId,
      authorName: original.authorName,
      authorCity: original.authorCity,
      type: original.type === 'poll' ? 'text' : original.type,
      content: original.type === 'poll' && original.poll ? original.poll.question : original.content,
      image: original.image,
    };

    const supabase = requireSupabase();
    const id = newId('repost');
    const { error } = await supabase.from('posts').insert({
      id,
      author_id: user.id,
      type: 'text',
      content: caption.trim(),
      repost_of_post_id: sourcePostId,
      repost_snapshot: source,
    });
    throwIfError(error, 'repost');
    return { feed: await loadPostBundle(user.id), created: true };
  },

  async deletePost(postId: string, userId: string): Promise<CitizenPost[]> {
    const supabase = requireSupabase();
    const { error } = await supabase.from('posts').delete().eq('id', postId).eq('author_id', userId);
    throwIfError(error, 'delete post');
    return loadPostBundle(userId);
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
    const existing = await postsSupabase.getById(event.id);
    if (existing) return loadPostBundle(user.id);

    const content = `📅 ${event.title}\n\n${event.description}\n\n📍 ${event.location}\n🗓 ${event.date} · ${event.time}`;
    const supabase = requireSupabase();
    const { error } = await supabase.from('posts').insert({
      id: event.id,
      author_id: user.id,
      type: 'image',
      content,
      image_url: event.image,
    });
    throwIfError(error, 'event post');
    return loadPostBundle(user.id);
  },
};
