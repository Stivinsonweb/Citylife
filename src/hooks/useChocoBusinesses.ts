import { useEffect, useState, useCallback } from 'react';
import { chocoDataService, ScrapedBusiness } from '@/services/chocoDataService';

export function useChocoBusinesses() {
  const [businesses, setBusinesses] = useState<ScrapedBusiness[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (force = false) => {
    setLoading(true);
    try {
      const data = await chocoDataService.getBusinesses(force);
      setBusinesses(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { businesses, loading, refresh };
}
