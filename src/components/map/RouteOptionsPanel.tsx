import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, ScrollView } from 'react-native';
import { Car, Footprints, Bike, Clock, MapPin } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { MapMarker } from '@/types';
import {
  fetchRouteOptions,
  getUserOrigin,
  RouteCoordinate,
  RouteOption,
  ROUTE_COLORS,
} from '@/services/routingService';

interface RouteOptionsPanelProps {
  destination: MapMarker;
  visible: boolean;
  origin?: RouteCoordinate | null;
  onSelectRoute: (route: RouteOption) => void;
  selectedRouteId?: string | null;
}

const modeIcon = {
  driving: Car,
  walking: Footprints,
  cycling: Bike,
};

export const RouteOptionsPanel: React.FC<RouteOptionsPanelProps> = ({
  destination,
  visible,
  origin: originProp,
  onSelectRoute,
  selectedRouteId,
}) => {
  const { colors } = useTheme();
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [loading, setLoading] = useState(false);
  const autoSelectedRef = useRef(false);
  const onSelectRouteRef = useRef(onSelectRoute);
  onSelectRouteRef.current = onSelectRoute;

  useEffect(() => {
    if (!visible) {
      autoSelectedRef.current = false;
      setRoutes([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      const origin =
        originProp ??
        (await getUserOrigin());
      const options = await fetchRouteOptions(origin, {
        latitude: destination.latitude,
        longitude: destination.longitude,
      });
      if (cancelled) return;
      setRoutes(options);
      setLoading(false);
      if (options[0] && !autoSelectedRef.current) {
        autoSelectedRef.current = true;
        onSelectRouteRef.current(options[0]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    visible,
    destination.id,
    destination.latitude,
    destination.longitude,
    originProp?.latitude,
    originProp?.longitude,
  ]);

  if (!visible) return null;

  const hasOsrm = routes.some((r) => r.source === 'osrm');

  return (
    <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.panelHeader}>
        <MapPin size={18} color={colors.primary} />
        <View style={{ flex: 1, marginLeft: Spacing.sm }}>
          <Text style={[Typography.titleMedium, { color: colors.text }]}>Rutas en el mapa</Text>
          <Text style={[Typography.bodySmall, { color: colors.textMuted }]} numberOfLines={1}>
            Hacia {destination.title}
          </Text>
        </View>
      </View>

      <Text style={[Typography.labelMedium, { color: colors.textMuted, marginTop: Spacing.xs }]}>
        {hasOsrm
          ? 'Tiempos calculados con OpenStreetMap según tu modo de movilidad.'
          : 'Tiempos aproximados según distancia y movilidad en la ciudad.'}
      </Text>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={colors.primary} />
          <Text style={[Typography.bodySmall, { color: colors.textMuted, marginTop: Spacing.sm }]}>
            Trazando rutas…
          </Text>
        </View>
      ) : (
        <ScrollView style={{ maxHeight: 220, marginTop: Spacing.sm }} showsVerticalScrollIndicator={false}>
          {routes.map((route) => {
            const Icon = modeIcon[route.mode];
            const selected = selectedRouteId === route.id;
            const modeColor = ROUTE_COLORS[route.mode];
            return (
              <Pressable
                key={route.id}
                onPress={() => onSelectRoute(route)}
                style={[
                  styles.routeRow,
                  {
                    borderColor: selected ? modeColor : colors.border,
                    backgroundColor: selected ? `${modeColor}18` : colors.card,
                  },
                ]}
              >
                <View style={[styles.iconWrap, { backgroundColor: selected ? modeColor : colors.surface }]}>
                  <Icon size={18} color={selected ? '#FFF' : colors.textSecondary} />
                </View>
                <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                  <Text style={[Typography.labelLarge, { color: colors.text }]}>{route.label}</Text>
                  <View style={styles.timeRow}>
                    <Clock size={14} color={colors.primary} />
                    <Text style={[Typography.titleMedium, { color: colors.primary, marginLeft: 6 }]}>
                      {route.durationLabel}
                    </Text>
                    <Text style={[Typography.labelMedium, { color: colors.textMuted, marginLeft: 8 }]}>
                      {route.etaLabel}
                    </Text>
                  </View>
                  <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginTop: 2 }]}>
                    {route.summary}
                  </Text>
                  {route.source === 'estimated' ? (
                    <Text style={[Typography.labelMedium, { color: colors.textMuted, marginTop: 2 }]}>
                      Estimado urbano
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {selectedRouteId && !loading ? (
        <Text style={[Typography.bodySmall, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.sm }]}>
          La ruta seleccionada se muestra trazada en el mapa. Permaneces en CityLife.
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  panel: {
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingBox: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    flexWrap: 'wrap',
  },
});
