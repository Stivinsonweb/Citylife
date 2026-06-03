import { useCallback, useEffect, useState } from 'react';
import { chocoImageService } from '@/services/chocoImageService';
import { useLocationStore } from '@/store/locationStore';
import { ChocoImage, ChocoImageCategory } from '@/types/chocoImages';

export function useChocoImages(category: ChocoImageCategory | 'slider') {
  const regionId = useLocationStore((s) => s.regionId);
  const ready = useLocationStore((s) => s.ready);
  const [images, setImages] = useState<ChocoImage[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const data =
        category === 'slider'
          ? await chocoImageService.getSliderImages()
          : await chocoImageService.getByCategory(category);
      setImages(data);
    } catch {
      setImages(chocoImageService.getFallback(category === 'slider' ? undefined : category));
    } finally {
      setLoading(false);
    }
  }, [category, regionId]);

  useEffect(() => {
    if (ready) reload();
  }, [reload, ready]);

  return { images, loading, reload };
}
