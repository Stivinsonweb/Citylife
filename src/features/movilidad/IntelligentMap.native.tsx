import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT, Region } from 'react-native-maps';
import { CHOCO_COORDS } from '@/constants';
import { categoryColors, IntelligentMapProps, MapRouteLayer } from './intelligentMap.types';

const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#1E293B' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#94A3B8' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0F172A' }] },
];

const FIT_PADDING = { top: 140, right: 48, bottom: 340, left: 48 };
const FIT_PADDING_ROUTE = { top: 72, right: 40, bottom: 120, left: 40 };

function resolveRouteLayers(
  routes: MapRouteLayer[] | undefined,
  routeCoordinates: IntelligentMapProps['routeCoordinates'],
  routeColor: string,
  routeId: string | null | undefined,
): MapRouteLayer[] {
  if (routes && routes.length > 0) return routes;
  if (routeCoordinates && routeCoordinates.length > 1) {
    return [{ id: routeId ?? 'single', coordinates: routeCoordinates, color: routeColor, selected: true }];
  }
  return [];
}

export const IntelligentMap: React.FC<IntelligentMapProps> = ({
  markers,
  colorScheme,
  selectedMarkerId,
  onMarkerPress,
  routes,
  routeCoordinates,
  routeColor = '#0057FF',
  routeId,
  originCoordinate,
  routeFocusMode = false,
}) => {
  const mapRef = useRef<MapView>(null);
  const routeLayers = useMemo(
    () => resolveRouteLayers(routes, routeCoordinates, routeColor, routeId),
    [routes, routeCoordinates, routeColor, routeId],
  );

  const sortedLayers = useMemo(
    () => [...routeLayers].sort((a, b) => Number(a.selected) - Number(b.selected)),
    [routeLayers],
  );

  useEffect(() => {
    if (!selectedMarkerId || !mapRef.current || routeFocusMode) return;
    const selected = markers.find((m) => m.id === selectedMarkerId);
    if (!selected) return;

    const region: Region = {
      latitude: selected.latitude,
      longitude: selected.longitude,
      latitudeDelta: 0.015,
      longitudeDelta: 0.015,
    };
    mapRef.current.animateToRegion(region, 500);
  }, [selectedMarkerId, markers, routeFocusMode]);

  useEffect(() => {
    if (!mapRef.current || routeLayers.length === 0) return;

    const fitCoords = routeLayers.flatMap((r) => r.coordinates);
    if (originCoordinate) fitCoords.push(originCoordinate);
    if (fitCoords.length < 2) return;

    mapRef.current.fitToCoordinates(fitCoords, {
      edgePadding: routeFocusMode ? FIT_PADDING_ROUTE : FIT_PADDING,
      animated: true,
    });
  }, [routeLayers, originCoordinate, routeFocusMode]);

  return (
    <MapView
      ref={mapRef}
      style={styles.map}
      provider={PROVIDER_DEFAULT}
      initialRegion={CHOCO_COORDS}
      customMapStyle={colorScheme === 'dark' ? darkMapStyle : undefined}
      showsUserLocation
      showsCompass
    >
      {sortedLayers.map((route) => {
        if (route.coordinates.length < 2) return null;
        const selected = Boolean(route.selected);
        return (
          <Polyline
            key={`route-${route.id}`}
            coordinates={route.coordinates}
            strokeColor={selected ? route.color : `${route.color}88`}
            strokeWidth={selected ? 7 : 4}
            lineDashPattern={selected ? undefined : [10, 7]}
            lineCap="round"
            lineJoin="round"
            zIndex={selected ? 2 : 1}
          />
        );
      })}
      {originCoordinate ? (
        <Marker coordinate={originCoordinate} title="Tu ubicación" pinColor="#0057FF" />
      ) : null}
      {markers.map((marker) => (
        <Marker
          key={marker.id}
          coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
          title={marker.title}
          description={marker.description}
          pinColor={categoryColors[marker.category]}
          onPress={() => onMarkerPress?.(marker)}
          opacity={selectedMarkerId && selectedMarkerId !== marker.id ? 0.65 : 1}
        />
      ))}
    </MapView>
  );
};

const styles = StyleSheet.create({
  map: { ...StyleSheet.absoluteFillObject },
});
