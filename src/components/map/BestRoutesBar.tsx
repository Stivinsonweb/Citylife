import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Car, Footprints, Bike, X, Menu } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { MapMarker } from '@/types';
import { RouteOption, ROUTE_COLORS } from '@/services/routingService';

interface BestRoutesBarProps {
  destination: MapMarker;
  routes: RouteOption[];
  routeCount?: number;
  selectedRouteId?: string | null;
  onSelectRoute: (route: RouteOption) => void;
  onClose: () => void;
  onShowControls?: () => void;
}

const modeIcon = {
  driving: Car,
  walking: Footprints,
  cycling: Bike,
};

export const BestRoutesBar: React.FC<BestRoutesBarProps> = ({
  destination,
  routes,
  routeCount,
  selectedRouteId,
  onSelectRoute,
  onClose,
  onShowControls,
}) => {
  const { colors } = useTheme();
  const selected = routes.find((r) => r.id === selectedRouteId) ?? routes[0];
  const selectedColor = selected ? ROUTE_COLORS[selected.mode] : colors.primary;

  return (
    <>
      <View style={styles.topWrap} pointerEvents="box-none">
        <View style={[styles.topPill, { backgroundColor: 'rgba(15,23,42,0.88)', borderColor: colors.border }]}>
          <Pressable
            onPress={onClose}
            style={[styles.iconBtn, { backgroundColor: 'rgba(255,255,255,0.08)' }]}
            accessibilityLabel="Cerrar ruta"
          >
            <X size={16} color="#FFF" />
          </Pressable>

          <View style={styles.topText}>
            <Text style={[Typography.labelLarge, { color: '#FFF' }]} numberOfLines={1}>
              {destination.title}
            </Text>
            {selected ? (
              <Text style={[Typography.labelMedium, { color: selectedColor }]} numberOfLines={1}>
                {selected.durationLabel} · {selected.mobilityHint}
                {routeCount && routeCount > 1 ? ` · ${routeCount} rutas en mapa` : ''}
              </Text>
            ) : null}
          </View>

          {onShowControls ? (
            <Pressable
              onPress={onShowControls}
              style={[styles.iconBtn, { backgroundColor: 'rgba(255,255,255,0.08)' }]}
              accessibilityLabel="Mostrar controles del mapa"
            >
              <Menu size={16} color="#FFF" />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.dockWrap} pointerEvents="box-none">
        <View style={[styles.modeDock, { backgroundColor: 'rgba(15,23,42,0.88)', borderColor: colors.border }]}>
          {routes.map((route) => {
            const Icon = modeIcon[route.mode];
            const active = route.id === selectedRouteId;
            const modeColor = ROUTE_COLORS[route.mode];
            return (
              <Pressable
                key={route.id}
                onPress={() => onSelectRoute(route)}
                style={[
                  styles.modeBtn,
                  active && { backgroundColor: `${modeColor}28`, borderColor: modeColor },
                ]}
                accessibilityLabel={`${route.mobilityHint}, ${route.durationLabel}`}
              >
                <Icon size={16} color={active ? modeColor : '#CBD5E1'} />
                <Text style={[Typography.labelMedium, { color: active ? modeColor : '#94A3B8', marginTop: 2 }]}>
                  {route.durationLabel}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  topWrap: {
    position: 'absolute',
    top: 52,
    left: Spacing.md,
    right: Spacing.md,
    zIndex: 3,
  },
  topPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 8,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  topText: {
    flex: 1,
    minWidth: 0,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockWrap: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    bottom: 88,
    zIndex: 3,
    alignItems: 'center',
  },
  modeDock: {
    flexDirection: 'row',
    gap: Spacing.xs,
    padding: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  modeBtn: {
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'transparent',
  },
});
