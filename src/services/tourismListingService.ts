import { STORAGE_KEYS } from '@/constants';
import { CreateTourismPayload, TourismSpot } from '@/types';
import { storageService } from '@/services/storageService';
import { placesService } from '@/services/placesService';
import { getActiveRegion } from '@/store/locationStore';
import { haversineKm, formatDistanceKm } from '@/utils/geo';
import { CHOCO_COORDS } from '@/constants';
import { withSupabase } from '@/services/withSupabase';
import { tourismSupabase } from '@/services/supabase/tourismSupabase';

export interface UserTourismRecord extends CreateTourismPayload {
  id: string;
  authorId: string;
  authorName: string;
  latitude: number;
  longitude: number;
  createdAt: string;
  rating: number;
  image: string;
}

async function readAll(): Promise<UserTourismRecord[]> {
  return (await storageService.getItem<UserTourismRecord[]>(STORAGE_KEYS.USER_TOURISM)) ?? [];
}

async function saveAll(items: UserTourismRecord[]): Promise<void> {
  await storageService.setItem(STORAGE_KEYS.USER_TOURISM, items);
}

async function geocodeLocation(location: string): Promise<{ latitude: number; longitude: number }> {
  const region = getActiveRegion();
  const results = await placesService.searchPlaces(`${location}, ${region.city}`);
  if (results[0]) {
    return { latitude: results[0].latitude, longitude: results[0].longitude };
  }
  return { latitude: region.latitude, longitude: region.longitude };
}

export const tourismListingService = {
  async getAll(): Promise<UserTourismRecord[]> {
    return withSupabase(() => readAll(), () => tourismSupabase.getListings());
  },

  async createListing(
    payload: CreateTourismPayload,
    user: { id: string; name: string },
  ): Promise<UserTourismRecord> {
    return withSupabase(
      async () => {
        const coords = await geocodeLocation(payload.location);
        const listing: UserTourismRecord = {
          ...payload,
          id: `user-tourism-${Date.now()}`,
          authorId: user.id,
          authorName: user.name,
          latitude: coords.latitude,
          longitude: coords.longitude,
          createdAt: new Date().toISOString(),
          rating: 4.5,
          image: payload.image ?? 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80',
        };
        const all = await readAll();
        await saveAll([listing, ...all]);
        return listing;
      },
      () => tourismSupabase.createListing(payload, user),
    );
  },

  toTourismSpot(listing: UserTourismRecord, originLat = CHOCO_COORDS.latitude, originLon = CHOCO_COORDS.longitude): TourismSpot {
    const km = haversineKm(originLat, originLon, listing.latitude, listing.longitude);
    return {
      id: listing.id,
      name: listing.name,
      location: listing.location,
      image: listing.image,
      rating: listing.rating,
      category: listing.category,
      distance: formatDistanceKm(km),
      latitude: listing.latitude,
      longitude: listing.longitude,
      authorId: listing.authorId,
      authorName: listing.authorName,
      description: listing.description,
    };
  },
};
