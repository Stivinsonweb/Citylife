import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Shield, Info, AlertTriangle } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { UrbanAlert } from '@/types';

interface AlertCardProps {
  alert: UrbanAlert;
}

const alertConfig = {
  info: { icon: Info, color: '#0057FF', bg: 'rgba(0, 87, 255, 0.1)' },
  warning: { icon: AlertTriangle, color: '#FFB300', bg: 'rgba(255, 179, 0, 0.1)' },
  emergency: { icon: Shield, color: '#FF3D00', bg: 'rgba(255, 61, 0, 0.1)' },
};

export const AlertCard: React.FC<AlertCardProps> = ({ alert }) => {
  const { colors, shadows } = useTheme();
  const config = alertConfig[alert.type];
  const Icon = config.icon;

  return (
    <View style={[styles.container, { backgroundColor: colors.card }, shadows.sm]}>
      <View style={[styles.iconWrap, { backgroundColor: config.bg }]}>
        <Icon size={20} color={config.color} strokeWidth={2} />
      </View>
      <View style={styles.content}>
        <Text style={[Typography.titleMedium, { color: colors.text }]}>{alert.title}</Text>
        <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginTop: 2 }]}>
          {alert.message}
        </Text>
        <View style={styles.meta}>
          <Text style={[Typography.labelMedium, { color: colors.textMuted }]}>{alert.location}</Text>
          <Text style={[Typography.labelMedium, { color: colors.textMuted }]}>{alert.timestamp}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    marginHorizontal: Spacing.xl,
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
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
  },
});
