import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ImageSlider } from '@/components/common/ImageSlider';
import { CHOCO_SLIDER_IMAGES } from '@/constants/sliderImages';
import { useChocoEvents, useRegion, useTheme } from '@/hooks';
import { Typography, Spacing } from '@/theme';
import { ChocoImageSlide } from '@/types/chocoImages';
import { chocoDataService } from '@/services/chocoDataService';
import { navigateToMapWithRoutes } from '@/utils/mapNavigation';
import { RegionProfile } from '@/constants/regions';

interface ChocoEventsSliderProps {
  title?: string;
  height?: number;
}

const buildDefaultSlides = (region: RegionProfile): ChocoImageSlide[] => {
  const eventImg = region.images.events[0] ?? CHOCO_SLIDER_IMAGES.culture;
  const tourismImg = region.images.tourism[0] ?? CHOCO_SLIDER_IMAGES.whales;
  const generalImg = region.images.general[0] ?? CHOCO_SLIDER_IMAGES.beach;
  const catalog = region.eventCatalog[0];

  return [
    {
      id: 'default-1',
      url: eventImg,
      title: catalog?.title ?? `Eventos en ${region.city}`,
      subtitle: `Próximo · ${region.city}`,
      latitude: catalog?.latitude ?? region.latitude,
      longitude: catalog?.longitude ?? region.longitude,
      mapCategory: 'event',
    },
    {
      id: 'default-2',
      url: tourismImg,
      title: `Turismo · ${region.label}`,
      subtitle: region.department,
      latitude: region.latitude,
      longitude: region.longitude,
      mapCategory: 'tourism',
    },
    {
      id: 'default-3',
      url: generalImg,
      title: `Cultura · ${region.city}`,
      subtitle: region.department,
      latitude: region.latitude,
      longitude: region.longitude,
      mapCategory: 'event',
    },
  ];
};

export const ChocoEventsSlider: React.FC<ChocoEventsSliderProps> = ({
  title,
  height = 220,
}) => {
  const { colors } = useTheme();
  const { region } = useRegion();
  const { all } = useChocoEvents();
  const sliderTitle = title ?? `Eventos · ${region.label}`;

  const slides: ChocoImageSlide[] = useMemo(() => {
    if (all.length === 0) return buildDefaultSlides(region);
    return all.slice(0, 10).map((ev) => chocoDataService.eventToSlide(ev));
  }, [all, region]);

  const handlePress = (slide: ChocoImageSlide) => {
    const event = all.find((e) => e.id === slide.id);
    if (event) {
      navigateToMapWithRoutes(chocoDataService.eventToMarker(event));
      return;
    }
    navigateToMapWithRoutes({
      id: slide.id,
      title: slide.title,
      description: slide.subtitle ?? `Evento · ${region.city}`,
      latitude: slide.latitude ?? region.latitude,
      longitude: slide.longitude ?? region.longitude,
      category: 'event',
      address: `${region.city}, ${region.department}`,
      source: 'fallback',
    });
  };

  return (
    <View>
      {sliderTitle ? (
        <Text style={[Typography.headlineMedium, styles.title, { color: colors.text }]}>{sliderTitle}</Text>
      ) : null}
      <ImageSlider slides={slides} height={height} horizontalPadding={Spacing.xl} onPress={handlePress} />
    </View>
  );
};

const styles = StyleSheet.create({
  title: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.sm },
});
