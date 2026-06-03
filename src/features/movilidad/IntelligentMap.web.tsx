import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { CHOCO_COORDS } from '@/constants';
import { loadLeaflet, LeafletModule } from '@/utils/loadLeaflet.web';
import { categoryColors, IntelligentMapProps, MAP_ZOOM, MapRouteLayer } from './intelligentMap.types';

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
  const containerRef = useRef<View>(null);
  const mapRef = useRef<LeafletModule['Map'] | null>(null);
  const layerRef = useRef<LeafletModule['LayerGroup'] | null>(null);
  const routesLayerRef = useRef<LeafletModule['LayerGroup'] | null>(null);
  const originLayerRef = useRef<LeafletModule['Marker'] | null>(null);
  const leafletRef = useRef<LeafletModule | null>(null);
  const onMarkerPressRef = useRef(onMarkerPress);
  const [mapError, setMapError] = useState<string | null>(null);

  onMarkerPressRef.current = onMarkerPress;

  const routeLayers = useMemo(
    () => resolveRouteLayers(routes, routeCoordinates, routeColor, routeId),
    [routes, routeCoordinates, routeColor, routeId],
  );

  useLayoutEffect(() => {
    let cancelled = false;
    const node = containerRef.current as unknown as HTMLElement | null;
    if (!node || mapRef.current) return;

    loadLeaflet()
      .then((L) => {
        if (cancelled || mapRef.current) return;

        leafletRef.current = L;
        const map = L.map(node, {
          zoomControl: false,
          attributionControl: true,
        }).setView([CHOCO_COORDS.latitude, CHOCO_COORDS.longitude], MAP_ZOOM);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(map);

        L.control.zoom({ position: 'bottomright' }).addTo(map);
        layerRef.current = L.layerGroup().addTo(map);
        routesLayerRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;
      })
      .catch(() => {
        if (!cancelled) setMapError('No se pudo cargar el mapa interactivo.');
      });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
      routesLayerRef.current = null;
      leafletRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    const L = leafletRef.current;
    if (!map || !layer || !L) return;

    layer.clearLayers();

    markers.forEach((marker) => {
      const color = categoryColors[marker.category];
      const isSelected = marker.id === selectedMarkerId;
      const icon = L.divIcon({
        className: '',
        html: `<div style="
          width:${isSelected ? 36 : 28}px;
          height:${isSelected ? 36 : 28}px;
          background:${color};
          border:3px solid #fff;
          border-radius:50% 50% 50% 0;
          transform:rotate(-45deg);
          box-shadow:0 2px 8px rgba(0,0,0,0.35);
        "></div>`,
        iconSize: [isSelected ? 36 : 28, isSelected ? 36 : 28],
        iconAnchor: [isSelected ? 18 : 14, isSelected ? 36 : 28],
      });

      const leafletMarker = L.marker([marker.latitude, marker.longitude], { icon })
        .bindPopup(`<strong>${marker.title}</strong><br/>${marker.description}`)
        .addTo(layer);

      leafletMarker.on('click', () => onMarkerPressRef.current?.(marker));
    });
  }, [markers, selectedMarkerId]);

  useEffect(() => {
    const map = mapRef.current;
    const routesLayer = routesLayerRef.current;
    const L = leafletRef.current;
    if (!map || !routesLayer || !L) return;

    routesLayer.clearLayers();
    originLayerRef.current?.remove();
    originLayerRef.current = null;

    const boundsPoints: [number, number][] = [];
    const sorted = [...routeLayers].sort((a, b) => Number(a.selected) - Number(b.selected));

    sorted.forEach((route) => {
      if (route.coordinates.length < 2) return;
      const latlngs = route.coordinates.map((c) => [c.latitude, c.longitude] as [number, number]);
      const selected = Boolean(route.selected);
      const polyline = L.polyline(latlngs, {
        color: route.color,
        weight: selected ? 7 : 4,
        opacity: selected ? 0.95 : 0.55,
        dashArray: selected ? undefined : '10 8',
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(routesLayer);

      if (route.label) polyline.bindPopup(route.label);
      latlngs.forEach((p) => boundsPoints.push(p));
    });

    if (originCoordinate) {
      originLayerRef.current = L.circleMarker([originCoordinate.latitude, originCoordinate.longitude], {
        radius: 8,
        color: '#0057FF',
        fillColor: '#0057FF',
        fillOpacity: 0.9,
        weight: 2,
      }).addTo(map);
      boundsPoints.push([originCoordinate.latitude, originCoordinate.longitude]);
    }

    if (boundsPoints.length > 1) {
      const padding: [number, number] = routeFocusMode ? [72, 40] : [140, 48];
      map.fitBounds(boundsPoints, { padding });
    }
  }, [routeLayers, originCoordinate, routeFocusMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedMarkerId || routeFocusMode) return;
    const selected = markers.find((m) => m.id === selectedMarkerId);
    if (!selected) return;
    map.flyTo([selected.latitude, selected.longitude], MAP_ZOOM + 1, { duration: 0.6 });
  }, [selectedMarkerId, markers, routeFocusMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getContainer().style.filter = colorScheme === 'dark' ? 'brightness(0.82) contrast(1.08)' : 'none';
  }, [colorScheme]);

  if (mapError) {
    return (
      <View style={[styles.container, styles.error]}>
        <Text style={styles.errorText}>{mapError}</Text>
      </View>
    );
  }

  return <View ref={containerRef} style={styles.container} />;
};

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFillObject, backgroundColor: '#CBD5E1', zIndex: 0 },
  error: { alignItems: 'center', justifyContent: 'center' },
  errorText: { color: '#64748B', fontFamily: 'Inter_400Regular', fontSize: 14 },
});
