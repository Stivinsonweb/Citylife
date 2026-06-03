import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Star, MapPin } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { Business } from '@/types';

interface BusinessCardProps {
  business: Business;
  onPress?: () => void;
}

export const BusinessCard: React.FC<BusinessCardProps> = ({ business, onPress }) => {
  const { colors, shadows } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        { backgroundColor: colors.card, opacity: pressed ? 0.95 : 1 },
        shadows.sm,
      ]}
    >
      <Image source={{ uri: business.image }} style={styles.image} contentFit="cover" />
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[Typography.titleMedium, { color: colors.text }]} numberOfLines={1}>
            {business.name}
          </Text>
          <View style={[styles.status, { backgroundColor: business.isOpen ? 'rgba(0,200,83,0.15)' : 'rgba(148,163,184,0.15)' }]}>
            <Text style={[Typography.labelMedium, { color: business.isOpen ? '#00C853' : colors.textMuted }]}>
              {business.isOpen ? 'Abierto' : 'Cerrado'}
            </Text>
          </View>
        </View>
        <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>{business.category}</Text>
        <View style={styles.footer}>
          <View style={styles.rating}>
            <Star size={14} color="#FFB300" fill="#FFB300" />
            <Text style={[Typography.labelMedium, { color: colors.text, marginLeft: 4 }]}>
              {business.rating}
            </Text>
          </View>
          <View style={styles.distance}>
            <MapPin size={12} color={colors.textMuted} />
            <Text style={[Typography.labelMedium, { color: colors.textMuted, marginLeft: 4 }]}>
              {business.distance}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
  },
  image: { width: 100, height: 100 },
  content: { flex: 1, padding: Spacing.md, justifyContent: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  status: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: BorderRadius.full },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.sm },
  rating: { flexDirection: 'row', alignItems: 'center' },
  distance: { flexDirection: 'row', alignItems: 'center' },
});
