import { create } from 'zustand';
import { MapMarker } from '@/types';

interface MapState {
  focusMarker: MapMarker | null;
  injectedMarkers: MapMarker[];
  focusCategory: MapMarker['category'] | null;
  openRoutesOnFocus: boolean;
  focusMarkerOnMap: (marker: MapMarker, options?: { openRoutes?: boolean }) => void;
  addInjectedMarker: (marker: MapMarker) => void;
  consumeFocus: () => MapMarker | null;
  consumeOpenRoutes: () => boolean;
  clearFocus: () => void;
}

export const useMapStore = create<MapState>((set, get) => ({
  focusMarker: null,
  injectedMarkers: [],
  focusCategory: null,
  openRoutesOnFocus: false,

  focusMarkerOnMap: (marker, options) => {
    const existing = get().injectedMarkers;
    const already = existing.some((m) => m.id === marker.id);
    set({
      focusMarker: marker,
      focusCategory: marker.category,
      openRoutesOnFocus: options?.openRoutes ?? false,
      injectedMarkers: already ? existing : [...existing, marker],
    });
  },

  addInjectedMarker: (marker) => {
    const existing = get().injectedMarkers;
    if (existing.some((m) => m.id === marker.id)) return;
    set({ injectedMarkers: [...existing, marker] });
  },

  consumeFocus: () => {
    const marker = get().focusMarker;
    if (!marker) return null;
    set({ focusMarker: null, focusCategory: null });
    return marker;
  },

  consumeOpenRoutes: () => {
    const shouldOpen = get().openRoutesOnFocus;
    if (shouldOpen) set({ openRoutesOnFocus: false });
    return shouldOpen;
  },

  clearFocus: () => set({ focusMarker: null, focusCategory: null, openRoutesOnFocus: false }),
}));
