import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Clock, MapPin, Navigation } from 'lucide-react-native';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { MOBILITY_ROUTES } from '@/data/modulesData';

const statusConfig = {
  normal: { label: 'Normal', color: '#00C853' },
  delayed: { label: 'Demora', color: '#FFB300' },
  closed: { label: 'Cerrado', color: '#FF3D00' },
};

export const MovilidadScreen: React.FC = () => {
  const { colors, shadows } = useTheme();

  return (
    <ModuleScreen title="Movilidad Inteligente" subtitle="Rutas y transporte en el Chocó">
      {MOBILITY_ROUTES.map((route) => {
        const status = statusConfig[route.status];
        return (
          <Pressable
            key={route.id}
            style={[styles.card, { backgroundColor: colors.card }, shadows.sm]}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.iconWrap, { backgroundColor: 'rgba(0,87,255,0.1)' }]}>
                <Navigation size={22} color={colors.primary} />
              </View>
              <View style={styles.cardTitle}>
                <Text style={[Typography.titleMedium, { color: colors.text }]}>{route.name}</Text>
                <View style={[styles.badge, { backgroundColor: `${status.color}20` }]}>
                  <Text style={[Typography.labelMedium, { color: status.color }]}>{status.label}</Text>
                </View>
              </View>
            </View>
            <View style={styles.meta}>
              <MapPin size={14} color={colors.textMuted} />
              <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginLeft: 6 }]}>
                {route.from} → {route.to}
              </Text>
            </View>
            <View style={styles.footer}>
              <View style={styles.meta}>
                <Clock size={14} color={colors.textMuted} />
                <Text style={[Typography.labelMedium, { color: colors.textMuted, marginLeft: 6 }]}>
                  {route.duration}
                </Text>
              </View>
              <Text style={[Typography.titleMedium, { color: colors.primary }]}>{route.price}</Text>
            </View>
          </Pressable>
        );
      })}
    </ModuleScreen>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  cardTitle: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: BorderRadius.full },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.md },
});
