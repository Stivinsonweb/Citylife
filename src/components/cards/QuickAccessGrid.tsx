import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import {
  Shield, Navigation, Palmtree, Calendar, ShoppingBag,
  Sparkles, Landmark, Siren, MessageCircle,
} from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { QuickAccess } from '@/types';

const iconMap: Record<string, React.ComponentType<{ size: number; color: string; strokeWidth?: number }>> = {
  Shield, Navigation, Palmtree, Calendar, ShoppingBag, Sparkles, Landmark, Siren, MessageCircle,
};

interface QuickAccessGridProps {
  items: QuickAccess[];
  onPress?: (item: QuickAccess) => void;
}

export const QuickAccessGrid: React.FC<QuickAccessGridProps> = ({ items, onPress }) => {
  const { colors, shadows } = useTheme();

  return (
    <View style={styles.grid}>
      {items.map((item) => {
        const Icon = iconMap[item.icon] ?? Sparkles;
        return (
          <Pressable
            key={item.id}
            onPress={() => onPress?.(item)}
            style={({ pressed }) => [
              styles.item,
              { backgroundColor: colors.card, opacity: pressed ? 0.9 : 1 },
              shadows.sm,
            ]}
          >
            <View style={[styles.iconWrap, { backgroundColor: `${item.color}18` }]}>
              <Icon size={22} color={item.color} strokeWidth={2} />
            </View>
            <Text style={[Typography.labelMedium, { color: colors.text, textAlign: 'center' }]} numberOfLines={1}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  item: {
    width: '22%',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    minWidth: 72,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
});
