import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MapPin } from 'lucide-react-native';
import { SliderImage } from '@/components/common/SliderImage';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { ChocoImageSlide } from '@/types/chocoImages';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ImageSliderProps {
  slides: ChocoImageSlide[];
  height?: number;
  onPress?: (slide: ChocoImageSlide) => void;
  horizontalPadding?: number;
  showMapHint?: boolean;
}

export const ImageSlider: React.FC<ImageSliderProps> = ({
  slides,
  height = 220,
  onPress,
  horizontalPadding = Spacing.xl,
  showMapHint = true,
}) => {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList<ChocoImageSlide>>(null);
  const slideWidth = SCREEN_WIDTH - horizontalPadding * 2;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / slideWidth);
    if (i >= 0 && i < slides.length && i !== index) setIndex(i);
  };

  const getItemLayout = useCallback(
    (_: unknown, i: number) => ({ length: slideWidth, offset: slideWidth * i, index: i }),
    [slideWidth],
  );

  if (!slides.length) return null;

  return (
    <View style={[styles.wrap, { marginHorizontal: horizontalPadding }]}>
      <FlatList
        ref={listRef}
        data={slides}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        snapToInterval={slideWidth}
        decelerationRate="fast"
        getItemLayout={getItemLayout}
        style={{ width: slideWidth, height, overflow: 'hidden' }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onPress?.(item)}
            style={[styles.slide, { width: slideWidth, height }]}
          >
            <SliderImage uri={item.url} style={styles.image} />
            <LinearGradient colors={['transparent', 'rgba(15,23,42,0.88)']} style={styles.gradient} />
            <View style={styles.caption}>
              <Text style={[Typography.titleLarge, { color: '#FFF' }]} numberOfLines={2}>
                {item.title}
              </Text>
              {item.subtitle ? (
                <Text style={[Typography.bodySmall, { color: 'rgba(255,255,255,0.8)', marginTop: 4 }]} numberOfLines={1}>
                  {item.subtitle}
                </Text>
              ) : null}
              {showMapHint && onPress ? (
                <View style={styles.mapHint}>
                  <MapPin size={12} color="#FFF" />
                  <Text style={[Typography.labelMedium, { color: '#FFF', marginLeft: 4 }]}>Toca para ver en mapa</Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        )}
      />
      <View style={styles.dots}>
        {slides.map((s, i) => (
          <View
            key={s.id}
            style={[
              styles.dot,
              { backgroundColor: i === index ? colors.primary : colors.border, width: i === index ? 18 : 6 },
            ]}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginBottom: Spacing.lg },
  slide: {
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    backgroundColor: '#1E293B',
  },
  image: { borderRadius: BorderRadius.xl },
  gradient: { ...StyleSheet.absoluteFillObject, top: '40%' },
  caption: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    bottom: Spacing.lg,
  },
  mapHint: { flexDirection: 'row', alignItems: 'center', marginTop: 6, opacity: 0.9 },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.sm,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
});
