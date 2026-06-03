import { CreateTourismPayload } from '@/types';
import { requireSupabase, newId, throwIfError } from '@/lib/supabaseHelpers';
import { placesService } from '@/services/placesService';
import { getActiveRegion } from '@/store/locationStore';
import { UserTourismRecord } from '@/services/tourismListingService';

export const tourismSupabase = {
  async getListings(): Promise<UserTourismRecord[]> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('tourism_listings')
      .select('*')
      .order('created_at', { ascending: false });
    throwIfError(error, 'tourism');
    return (data ?? []).map((t) => ({
      id: t.id as string,
      authorId: t.author_id as string,
      authorName: '',
      name: t.name as string,
      category: t.category as string,
      description: t.description as string,
      location: t.location as string,
      latitude: t.latitude as number,
      longitude: t.longitude as number,
      image: (t.image_url as string) ?? '',
      rating: Number(t.rating ?? 0),
      createdAt: t.created_at as string,
    }));
  },

  async createListing(
    payload: CreateTourismPayload,
    user: { id: string; name: string },
  ): Promise<UserTourismRecord> {
    const region = getActiveRegion();
    const results = await placesService.searchPlaces(`${payload.location}, ${region.city}`);
    const coords = results[0]
      ? { latitude: results[0].latitude, longitude: results[0].longitude }
      : { latitude: region.latitude, longitude: region.longitude };

    const supabase = requireSupabase();
    const id = newId('tourism');
    const { error } = await supabase.from('tourism_listings').insert({
      id,
      author_id: user.id,
      name: payload.name,
      category: payload.category,
      description: payload.description,
      location: payload.location,
      latitude: coords.latitude,
      longitude: coords.longitude,
      image_url: payload.image ?? '',
      rating: 0,
    });
    throwIfError(error, 'tourism create');
    return {
      id,
      authorId: user.id,
      authorName: user.name,
      name: payload.name,
      category: payload.category,
      description: payload.description,
      location: payload.location,
      latitude: coords.latitude,
      longitude: coords.longitude,
      image: payload.image ?? '',
      rating: 0,
      createdAt: new Date().toISOString(),
    };
  },
};
