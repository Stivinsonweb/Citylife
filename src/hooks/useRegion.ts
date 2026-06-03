import { useEffect } from 'react';
import { useLocationStore } from '@/store/locationStore';
import { useAuthStore } from '@/store';

export function useRegion() {
  const region = useLocationStore((s) => s.region);
  const regionId = useLocationStore((s) => s.regionId);
  const city = useLocationStore((s) => s.city);
  const department = useLocationStore((s) => s.department);
  const latitude = useLocationStore((s) => s.latitude);
  const longitude = useLocationStore((s) => s.longitude);
  const label = useLocationStore((s) => s.label);
  const ready = useLocationStore((s) => s.ready);
  const hydrate = useLocationStore((s) => s.hydrate);
  const refresh = useLocationStore((s) => s.refresh);
  const userCity = useAuthStore((s) => s.user?.city);

  useEffect(() => {
    if (!ready) hydrate(userCity);
  }, [ready, hydrate, userCity]);

  return { region, regionId, city, department, latitude, longitude, label, ready, refresh };
}
