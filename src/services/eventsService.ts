import { STORAGE_KEYS } from '@/constants';
import { CreateEventPayload } from '@/types';
import { storageService } from '@/services/storageService';
import { placesService } from '@/services/placesService';
import { ScrapedEvent } from '@/services/chocoDataService';
import { EventTiming } from '@/constants/chocoEvents';
import { getActiveRegion } from '@/store/locationStore';
import { withSupabase } from '@/services/withSupabase';
import { eventsSupabase } from '@/services/supabase/eventsSupabase';

export interface UserEventRecord extends CreateEventPayload {
  id: string;
  authorId: string;
  authorName: string;
  latitude: number;
  longitude: number;
  createdAt: string;
  image: string;
  category: string;
  attendees: number;
}

async function readAll(): Promise<UserEventRecord[]> {
  return (await storageService.getItem<UserEventRecord[]>(STORAGE_KEYS.USER_EVENTS)) ?? [];
}

async function saveAll(events: UserEventRecord[]): Promise<void> {
  await storageService.setItem(STORAGE_KEYS.USER_EVENTS, events);
}

async function geocodeLocation(location: string): Promise<{ latitude: number; longitude: number }> {
  const region = getActiveRegion();
  const results = await placesService.searchPlaces(`${location}, ${region.city}`);
  if (results[0]) {
    return { latitude: results[0].latitude, longitude: results[0].longitude };
  }
  return { latitude: region.latitude, longitude: region.longitude };
}

export const eventsService = {
  async getUserEvents(): Promise<UserEventRecord[]> {
    return withSupabase(() => readAll(), () => eventsSupabase.getUserEvents());
  },

  async createEvent(
    payload: CreateEventPayload,
    user: { id: string; name: string },
  ): Promise<UserEventRecord> {
    return withSupabase(
      async () => {
        const coords = await geocodeLocation(payload.location);
        const event: UserEventRecord = {
          ...payload,
          id: `user-event-${Date.now()}`,
          authorId: user.id,
          authorName: user.name,
          latitude: coords.latitude,
          longitude: coords.longitude,
          createdAt: new Date().toISOString(),
          image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&q=80',
          category: 'Comunidad',
          attendees: 0,
        };
        const all = await readAll();
        await saveAll([event, ...all]);
        return event;
      },
      () => eventsSupabase.createEvent(payload, user),
    );
  },

  toScrapedEvent(event: UserEventRecord): ScrapedEvent {
    const now = new Date();
    return {
      id: event.id,
      markerId: event.id,
      title: event.title,
      date: event.date,
      time: event.time,
      location: event.location,
      image: event.image,
      category: event.category,
      attendees: event.attendees,
      latitude: event.latitude,
      longitude: event.longitude,
      source: 'user',
      timing: 'upcoming' as EventTiming,
      year: now.getFullYear(),
      authorId: event.authorId,
      description: event.description,
    };
  },
};
