import { useEffect, useState, useCallback, useMemo } from 'react';
import { chocoDataService, ChocoEventsResult, ScrapedEvent } from '@/services/chocoDataService';
import { useLocationStore } from '@/store/locationStore';
import { useEventsStore } from '@/store/eventsStore';
import { eventsService } from '@/services/eventsService';

const EMPTY: ChocoEventsResult = { upcoming: [], past: [], all: [] };

function mergeEvents(catalog: ChocoEventsResult, userEvents: ScrapedEvent[]): ChocoEventsResult {
  if (userEvents.length === 0) return catalog;
  return {
    upcoming: [...userEvents, ...catalog.upcoming],
    past: catalog.past,
    all: [...userEvents, ...catalog.all],
  };
}

export function useChocoEvents() {
  const regionId = useLocationStore((s) => s.regionId);
  const ready = useLocationStore((s) => s.ready);
  const userEventRecords = useEventsStore((s) => s.userEvents);
  const hydrateUserEvents = useEventsStore((s) => s.hydrate);
  const [catalogData, setCatalogData] = useState<ChocoEventsResult>(EMPTY);
  const [loading, setLoading] = useState(true);

  const userEvents = useMemo(
    () => userEventRecords.map((e) => eventsService.toScrapedEvent(e)),
    [userEventRecords],
  );

  const refresh = useCallback(async (force = false) => {
    setLoading(true);
    try {
      await hydrateUserEvents();
      const result = await chocoDataService.getChocoEvents(force);
      setCatalogData(result);
    } finally {
      setLoading(false);
    }
  }, [regionId, hydrateUserEvents]);

  useEffect(() => {
    if (ready) refresh();
  }, [refresh, ready]);

  const data = useMemo(() => mergeEvents(catalogData, userEvents), [catalogData, userEvents]);

  return {
    upcoming: data.upcoming,
    past: data.past,
    all: data.all,
    events: data.all,
    loading,
    refresh,
  };
}
