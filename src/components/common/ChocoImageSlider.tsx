import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ImageSlider } from '@/components/common/ImageSlider';
import { chocoImageService } from '@/services/chocoImageService';
import { useTheme } from '@/hooks';
import { Typography, Spacing } from '@/theme';
import { ChocoImage, ChocoImageCategory, ChocoImageSlide } from '@/types/chocoImages';
import { chocoSlideToMarker, navigateToMapMarker } from '@/utils/mapNavigation';

interface ChocoImageSliderProps {
  title?: string;
  category?: ChocoImageCategory | 'slider';
  height?: number;
  onSlidePress?: (slide: ChocoImageSlide) => void;
  navigateOnPress?: boolean;
}

function mapImagesToSlides(images: ChocoImage[]): ChocoImageSlide[] {
  return images.map((img) => ({
    id: img.id,
    url: img.url,
    title: img.title,
    subtitle:
      img.category === 'tourism'
        ? 'Turismo · Chocó'
        : img.category === 'commerce'
          ? 'Comercio local'
          : 'Pacífico colombiano',
    latitude: img.latitude,
    longitude: img.longitude,
    mapCategory: img.mapCategory,
  }));
}

function getInitialSlides(category: ChocoImageCategory | 'slider'): ChocoImageSlide[] {
  const fb = chocoImageService.getFallback(category === 'slider' ? undefined : category);
  return mapImagesToSlides(fb.slice(0, category === 'slider' ? 6 : 4));
}

export const ChocoImageSlider: React.FC<ChocoImageSliderProps> = ({
  title = 'Descubre el Chocó',
  category = 'slider',
  height = 220,
  onSlidePress,
  navigateOnPress = true,
}) => {
  const { colors } = useTheme();
  const [slides, setSlides] = useState<ChocoImageSlide[]>(() => getInitialSlides(category));

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const images =
          category === 'slider'
            ? await chocoImageService.getSliderImages()
            : await chocoImageService.getByCategory(category);
        if (!active || images.length === 0) return;
        setSlides(mapImagesToSlides(images));
      } catch {
        if (active) setSlides(getInitialSlides(category));
      }
    })();
    return () => {
      active = false;
    };
  }, [category]);

  const handlePress = useCallback(
    (slide: ChocoImageSlide) => {
      if (onSlidePress) {
        onSlidePress(slide);
        return;
      }
      if (navigateOnPress) {
        navigateToMapMarker(chocoSlideToMarker(slide));
      }
    },
    [navigateOnPress, onSlidePress],
  );

  if (!slides.length) return null;

  return (
    <View>
      {title ? (
        <Text style={[Typography.headlineMedium, styles.title, { color: colors.text }]}>{title}</Text>
      ) : null}
      <ImageSlider
        slides={slides}
        height={height}
        horizontalPadding={Spacing.xl}
        onPress={navigateOnPress || onSlidePress ? handlePress : undefined}
        showMapHint={navigateOnPress || !!onSlidePress}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  title: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.sm },
});
