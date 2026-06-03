import { router, Href } from 'expo-router';
import { MODULE_ROUTES } from '@/constants/routes';
import { MapMarker, TourismSpot } from '@/types';
import { useMapStore } from '@/store/mapStore';

export function navigateToMapMarker(marker: MapMarker, openRoutes = false): void {
  useMapStore.getState().focusMarkerOnMap(marker, { openRoutes });
  router.push(MODULE_ROUTES.mapTab as Href);
}

export function navigateToMapWithRoutes(marker: MapMarker): void {
  navigateToMapMarker(marker, true);
}

export function tourismSpotToMarker(spot: TourismSpot): MapMarker {
  return {
    id: `tourism-${spot.id}`,
    title: spot.name,
    description: spot.description ?? `${spot.category} · ${spot.rating}★`,
    latitude: spot.latitude ?? 5.6944,
    longitude: spot.longitude ?? -76.6581,
    category: 'tourism',
    address: spot.location,
    source: 'fallback',
  };
}

export function productToMarker(product: {
  id: string;
  name: string;
  seller: string;
  category: string;
  latitude?: number;
  longitude?: number;
}): MapMarker {
  return {
    id: `food-${product.id}`,
    title: product.name,
    description: `${product.category} · ${product.seller}`,
    latitude: product.latitude ?? 5.6944,
    longitude: product.longitude ?? -76.6581,
    category: 'commerce',
    address: product.seller,
    source: 'fallback',
  };
}

export function chocoSlideToMarker(slide: {
  id: string;
  title: string;
  subtitle?: string;
  latitude?: number;
  longitude?: number;
  mapCategory?: MapMarker['category'];
}): MapMarker {
  return {
    id: `slide-${slide.id}`,
    title: slide.title,
    description: slide.subtitle ?? 'Lugar del Chocó · CityLife',
    latitude: slide.latitude ?? 5.6944,
    longitude: slide.longitude ?? -76.6581,
    category: slide.mapCategory ?? 'tourism',
    address: 'Chocó, Colombia',
    source: 'fallback',
  };
}
