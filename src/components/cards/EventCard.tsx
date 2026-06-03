import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Calendar, Users } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { Event } from '@/types';

interface EventCardProps {
  event: Event;
  onPress?: () => void;
  onLocationPress?: () => void;
}

export const EventCard: React.FC<EventCardProps> = ({ event, onPress, onLocationPress }) => {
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
      <Image source={{ uri: event.image }} style={styles.image} contentFit="cover" />
      <View style={styles.content}>
        <View style={styles.badge}>
          <Text style={[Typography.labelMedium, { color: colors.primary }]}>{event.category}</Text>
        </View>
        <Text style={[Typography.titleMedium, { color: colors.text }]} numberOfLines={2}>
          {event.title}
        </Text>
        <View style={styles.meta}>
          <View style={styles.metaItem}>
            <Calendar size={14} color={colors.textMuted} />
            <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginLeft: 6 }]}>
              {event.date} · {event.time}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Users size={14} color={colors.textMuted} />
            <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginLeft: 6 }]}>
              {event.attendees}
            </Text>
          </View>
        </View>
        <Pressable onPress={onLocationPress ?? onPress} disabled={!onLocationPress && !onPress}>
          <Text style={[Typography.bodySmall, { color: colors.primary }]} numberOfLines={1}>
            📍 {event.location}
          </Text>
        </Pressable>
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
  image: { width: 110, height: 130 },
  content: { flex: 1, padding: Spacing.md },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 87, 255, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    marginBottom: 6,
  },
  meta: { flexDirection: 'row', gap: 12, marginVertical: 6 },
  metaItem: { flexDirection: 'row', alignItems: 'center' },
});
