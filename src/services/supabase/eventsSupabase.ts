import { CreateEventPayload } from '@/types';
import { requireSupabase, newId, throwIfError } from '@/lib/supabaseHelpers';
import { placesService } from '@/services/placesService';
import { getActiveRegion } from '@/store/locationStore';
import { UserEventRecord } from '@/services/eventsService';

export const eventsSupabase = {
  async getUserEvents(): Promise<UserEventRecord[]> {
    const supabase = requireSupabase();
    const { data, error } = await supabase.from('events').select('*').order('created_at', { ascending: false });
    throwIfError(error, 'events');
    return (data ?? []).map((e) => ({
      id: e.id as string,
      title: e.title as string,
      description: e.description as string,
      date: e.event_date as string,
      time: e.event_time as string,
      location: e.location as string,
      authorId: e.author_id as string,
      authorName: '',
      latitude: e.latitude as number,
      longitude: e.longitude as number,
      createdAt: e.created_at as string,
      image: (e.image_url as string) ?? '',
      category: (e.category as string) ?? 'Comunidad',
      attendees: (e.attendees_count as number) ?? 0,
    }));
  },

  async createEvent(
    payload: CreateEventPayload,
    user: { id: string; name: string },
  ): Promise<UserEventRecord> {
    const region = getActiveRegion();
    const results = await placesService.searchPlaces(`${payload.location}, ${region.city}`);
    const coords = results[0]
      ? { latitude: results[0].latitude, longitude: results[0].longitude }
      : { latitude: region.latitude, longitude: region.longitude };

    const supabase = requireSupabase();
    const id = newId('event');
    const row = {
      id,
      author_id: user.id,
      title: payload.title,
      description: payload.description,
      event_date: payload.date,
      event_time: payload.time,
      location: payload.location,
      latitude: coords.latitude,
      longitude: coords.longitude,
      image_url: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&q=80',
      category: 'Comunidad',
      attendees_count: 0,
    };
    const { error } = await supabase.from('events').insert(row);
    throwIfError(error, 'create event');
    return {
      ...payload,
      id,
      authorId: user.id,
      authorName: user.name,
      latitude: coords.latitude,
      longitude: coords.longitude,
      createdAt: new Date().toISOString(),
      image: row.image_url,
      category: row.category,
      attendees: 0,
    };
  },
};
