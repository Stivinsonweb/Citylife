import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CreditCard, Calendar, Bell, Ticket } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { Activity } from '@/types';
import { formatCurrency } from '@/utils';

const iconMap = {
  payment: CreditCard,
  booking: Ticket,
  alert: Bell,
  event: Calendar,
};

interface ActivityItemProps {
  activity: Activity;
}

export const ActivityItem: React.FC<ActivityItemProps> = ({ activity }) => {
  const { colors, shadows } = useTheme();
  const Icon = iconMap[activity.type];

  return (
    <View style={[styles.container, { backgroundColor: colors.card }, shadows.sm]}>
      <View style={[styles.iconWrap, { backgroundColor: 'rgba(0, 87, 255, 0.1)' }]}>
        <Icon size={20} color={colors.primary} strokeWidth={2} />
      </View>
      <View style={styles.content}>
        <Text style={[Typography.titleMedium, { color: colors.text }]}>{activity.title}</Text>
        <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>{activity.subtitle}</Text>
      </View>
      <View style={styles.right}>
        {activity.amount !== undefined && (
          <Text
            style={[
              Typography.labelLarge,
              { color: activity.amount > 0 ? colors.success : colors.text },
            ]}
          >
            {formatCurrency(activity.amount)}
          </Text>
        )}
        <Text style={[Typography.labelMedium, { color: colors.textMuted }]}>{activity.timestamp}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  content: { flex: 1 },
  right: { alignItems: 'flex-end' },
});
