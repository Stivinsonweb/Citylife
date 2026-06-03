import { create } from 'zustand';
import { CreateTourismPayload } from '@/types';
import { tourismListingService, UserTourismRecord } from '@/services/tourismListingService';

interface TourismState {
  listings: UserTourismRecord[];
  loading: boolean;
  hydrate: () => Promise<void>;
  createListing: (payload: CreateTourismPayload, user: { id: string; name: string }) => Promise<UserTourismRecord>;
}

export const useTourismStore = create<TourismState>((set, get) => ({
  listings: [],
  loading: false,

  hydrate: async () => {
    set({ loading: true });
    const listings = await tourismListingService.getAll();
    set({ listings, loading: false });
  },

  createListing: async (payload, user) => {
    const listing = await tourismListingService.createListing(payload, user);
    set({ listings: [listing, ...get().listings] });
    return listing;
  },
}));
