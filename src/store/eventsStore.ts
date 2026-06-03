import { create } from 'zustand';
import { CreateEventPayload } from '@/types';
import { eventsService, UserEventRecord } from '@/services/eventsService';
import { postsService } from '@/services/postsService';
import { usePostsStore } from '@/store/postsStore';

export type EventAuthor = {
  id: string;
  name: string;
  avatar?: string;
  city: string;
};

interface EventsState {
  userEvents: UserEventRecord[];
  loading: boolean;
  hydrate: () => Promise<void>;
  createEvent: (payload: CreateEventPayload, user: EventAuthor) => Promise<UserEventRecord>;
}

export const useEventsStore = create<EventsState>((set, get) => ({
  userEvents: [],
  loading: false,

  hydrate: async () => {
    set({ loading: true });
    const userEvents = await eventsService.getUserEvents();
    set({ userEvents, loading: false });
  },

  createEvent: async (payload, user) => {
    const event = await eventsService.createEvent(payload, user);
    set({ userEvents: [event, ...get().userEvents] });
    await postsService.createPostFromEvent(event, user);
    await usePostsStore.getState().hydrate(user.id);
    return event;
  },
}));
