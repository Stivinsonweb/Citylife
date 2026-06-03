import { create } from 'zustand';
import { CitizenPost, CreatePostPayload } from '@/types';
import { postsService } from '@/services/postsService';

interface PostsState {
  posts: CitizenPost[];
  myPosts: CitizenPost[];
  loading: boolean;
  currentUserId: string | null;
  hydrate: (userId?: string) => Promise<void>;
  loadMyPosts: (userId: string) => Promise<void>;
  createPost: (data: CreatePostPayload) => Promise<void>;
  toggleLike: (postId: string, userId: string) => Promise<void>;
  setReaction: (postId: string, userId: string, emoji: string) => Promise<void>;
  votePoll: (postId: string, optionId: string, userId: string) => Promise<void>;
  addComment: (
    postId: string,
    data: {
      authorId: string;
      authorName: string;
      authorAvatar?: string;
      text: string;
      timestamp: string;
      parentId?: string;
    },
    userId: string,
  ) => Promise<void>;
  reportPost: (postId: string, userId: string) => Promise<void>;
  hidePost: (postId: string, userId: string) => Promise<void>;
  unhidePost: (postId: string, userId: string) => Promise<void>;
  repostPost: (originalPostId: string, user: { id: string; name: string; avatar?: string; city: string }) => Promise<boolean>;
  deletePost: (postId: string, userId: string) => Promise<void>;
}

export const usePostsStore = create<PostsState>((set, get) => ({
  posts: [],
  myPosts: [],
  loading: true,
  currentUserId: null,

  hydrate: async (userId) => {
    set({ loading: true, currentUserId: userId ?? null });
    const posts = await postsService.getAll(userId);
    const myPosts = userId ? await postsService.getByAuthor(userId) : [];
    set({ posts, myPosts, loading: false });
  },

  loadMyPosts: async (userId) => {
    const myPosts = await postsService.getByAuthor(userId);
    set({ myPosts });
  },

  createPost: async (data) => {
    await postsService.createPost(data);
    const userId = get().currentUserId ?? data.authorId;
    const posts = await postsService.getAll(userId);
    const myPosts = await postsService.getByAuthor(userId);
    set({ posts, myPosts });
  },

  toggleLike: async (postId, userId) => {
    const posts = await postsService.setReaction(postId, userId, '👍');
    const myPosts = await postsService.getByAuthor(userId);
    set({ posts, myPosts });
  },

  setReaction: async (postId, userId, emoji) => {
    const posts = await postsService.setReaction(postId, userId, emoji);
    const myPosts = await postsService.getByAuthor(userId);
    set({ posts, myPosts });
  },

  votePoll: async (postId, optionId, userId) => {
    const posts = await postsService.votePoll(postId, optionId, userId);
    set({ posts });
  },

  addComment: async (postId, data, userId) => {
    const posts = await postsService.addComment(postId, data, userId);
    const myPosts = await postsService.getByAuthor(userId);
    set({ posts, myPosts });
  },

  reportPost: async (postId, userId) => {
    const posts = await postsService.reportPost(postId, userId);
    set({ posts });
  },

  hidePost: async (postId, userId) => {
    const posts = await postsService.hidePost(postId, userId);
    set({ posts });
  },

  unhidePost: async (postId, userId) => {
    const posts = await postsService.unhidePost(postId, userId);
    set({ posts });
  },

  repostPost: async (originalPostId, user) => {
    const { feed, created } = await postsService.repostPost(user, originalPostId);
    const myPosts = await postsService.getByAuthor(user.id);
    set({ posts: feed, myPosts });
    return created;
  },

  deletePost: async (postId, userId) => {
    const posts = await postsService.deletePost(postId, userId);
    const myPosts = await postsService.getByAuthor(userId);
    set({ posts, myPosts });
  },
}));
