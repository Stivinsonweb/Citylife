import { create } from 'zustand';
import { DEFAULT_REGION_ID, RegionId, RegionProfile, getRegionProfile } from '@/constants/regions';
import { DeviceLocation, locationService } from '@/services/locationService';

interface LocationState {
  regionId: RegionId;
  region: RegionProfile;
  city: string;
  department: string;
  latitude: number;
  longitude: number;
  label: string;
  ready: boolean;
  hydrate: (fallbackCity?: string) => Promise<void>;
  refresh: () => Promise<void>;
}

export const useLocationStore = create<LocationState>((set) => ({
  regionId: DEFAULT_REGION_ID,
  region: getRegionProfile(DEFAULT_REGION_ID),
  city: getRegionProfile(DEFAULT_REGION_ID).city,
  department: getRegionProfile(DEFAULT_REGION_ID).department,
  latitude: getRegionProfile(DEFAULT_REGION_ID).latitude,
  longitude: getRegionProfile(DEFAULT_REGION_ID).longitude,
  label: getRegionProfile(DEFAULT_REGION_ID).label,
  ready: false,

  hydrate: async (fallbackCity) => {
    const loc = await locationService.detectLocation(fallbackCity);
    const region = getRegionProfile(loc.regionId);
    set({
      regionId: loc.regionId,
      region,
      city: loc.city,
      department: loc.department,
      latitude: loc.latitude,
      longitude: loc.longitude,
      label: loc.label,
      ready: true,
    });
  },

  refresh: async () => {
    const { city } = useLocationStore.getState();
    await useLocationStore.getState().hydrate(city);
  },
}));

export function getActiveRegion(): RegionProfile {
  return useLocationStore.getState().region;
}
