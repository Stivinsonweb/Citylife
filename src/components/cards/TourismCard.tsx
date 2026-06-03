import React from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Star } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { TourismSpot } from '@/types';

const CARD_WIDTH = Dimensions.get('window').width * 0.65;

interface TourismCardProps {
  spot: TourismSpot;
  onPress?: () => void;
}

export const TourismCard: React.FC<TourismCardProps> = ({ spot, onPress }) => {
  const { colors, shadows } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        { backgroundColor: colors.card, opacity: pressed ? 0.95 : 1 },
        shadows.md,
      ]}
    >
      <Image source={{ uri: spot.image }} style={styles.image} contentFit="cover" transition={300} />
      <LinearGradient
        colors={['transparent', 'rgba(15, 23, 42, 0.85)']}
        style={styles.gradient}
      />
      <View style={styles.overlay}>
        <View style={styles.badge}>
          <Text style={[Typography.labelMedium, { color: '#FFF' }]}>{spot.category}</Text>
        </View>
        <Text style={[Typography.titleLarge, { color: '#FFF' }]} numberOfLines={1}>
          {spot.name}
        </Text>
        <View style={styles.row}>
          <Text style={[Typography.bodySmall, { color: 'rgba(255,255,255,0.8)' }]}>
            {spot.location}
          </Text>
          <View style={styles.rating}>
            <Star size={12} color="#FFB300" fill="#FFB300" />
            <Text style={[Typography.labelMedium, { color: '#FFF', marginLeft: 4 }]}>
              {spot.rating}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    height: 220,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    marginRight: Spacing.lg,
  },
  image: { ...StyleSheet.absoluteFillObject },
  gradient: {
    ...StyleSheet.absoluteFillObject,
    top: '40%',
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: Spacing.lg,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 87, 255, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  rating: { flexDirection: 'row', alignItems: 'center' },
});
