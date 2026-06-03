import { Platform } from 'react-native';
import { OSM_USER_AGENT } from '@/constants';
import {
  DEFAULT_REGION_ID,
  RegionId,
  RegionProfile,
  detectRegionFromCoords,
  detectRegionFromPlaceName,
  getRegionProfile,
} from '@/constants/regions';

export interface DeviceLocation {
  latitude: number;
  longitude: number;
  city: string;
  department: string;
  label: string;
  regionId: RegionId;
}

async function getDeviceCoords(): Promise<{ latitude: number; longitude: number } | null> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.geolocation) {
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => resolve(null),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
      );
    });
  }
  return null;
}

async function reverseGeocode(lat: number, lng: number): Promise<{ city: string; department: string; label: string } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=es`;
    const res = await fetch(url, { headers: { 'User-Agent': OSM_USER_AGENT, Accept: 'application/json' } });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      address?: { city?: string; town?: string; village?: string; state?: string; county?: string };
      display_name?: string;
    };
    const city = data.address?.city ?? data.address?.town ?? data.address?.village ?? 'Tu ubicación';
    const department = data.address?.state ?? data.address?.county ?? '';
    return { city, department, label: data.display_name?.split(',')[0] ?? city };
  } catch {
    return null;
  }
}

function resolveRegion(lat: number, lng: number, placeText?: string): RegionId {
  const byName = placeText ? detectRegionFromPlaceName(placeText) : null;
  if (byName) return byName;
  return detectRegionFromCoords(lat, lng);
}

export const locationService = {
  async detectLocation(fallbackCity?: string): Promise<DeviceLocation> {
    const coords = await getDeviceCoords();
    const fallback = getRegionProfile(DEFAULT_REGION_ID);

    if (!coords) {
      const byCity = fallbackCity ? detectRegionFromPlaceName(fallbackCity) : null;
      const regionId = byCity ?? DEFAULT_REGION_ID;
      const region = getRegionProfile(regionId);
      return {
        latitude: region.latitude,
        longitude: region.longitude,
        city: fallbackCity ?? region.city,
        department: region.department,
        label: region.label,
        regionId,
      };
    }

    const geo = await reverseGeocode(coords.latitude, coords.longitude);
    const placeText = `${geo?.city ?? ''} ${geo?.department ?? ''}`;
    const regionId = resolveRegion(coords.latitude, coords.longitude, placeText);
    const region = getRegionProfile(regionId);

    return {
      latitude: coords.latitude,
      longitude: coords.longitude,
      city: geo?.city ?? region.city,
      department: geo?.department ?? region.department,
      label: region.label,
      regionId,
    };
  },

  getRegionProfile,
};

export type { RegionProfile, RegionId };
