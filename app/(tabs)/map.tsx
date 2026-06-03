import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  TextInput,
  Alert,
  PanResponder,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  Layers,
  Navigation,
  Shield,
  Store,
  RefreshCw,
  Search,
  Calendar,
  ChevronUp,
  ChevronDown,
  Map as MapIcon,
  Route,
} from 'lucide-react-native';
import { ScreenLayout } from '@/components/layouts/ScreenLayout';
import { GlassPanel } from '@/components/common/GlassPanel';
import { IntelligentMap } from '@/features/movilidad/IntelligentMap';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { MapMarker } from '@/types';
import { placesService, PlaceSearchHit } from '@/services/placesService';
import { useMapStore } from '@/store/mapStore';
import { BestRoutesBar } from '@/components/map/BestRoutesBar';
import {
  fetchRouteOptions,
  getBestRoutesByMode,
  getRecommendedRoute,
  getUserOrigin,
  RouteOption,
  RouteCoordinate,
  ROUTE_COLORS,
} from '@/services/routingService';
import { notificationSuccess } from '@/utils/haptics';
import { formatDistanceKm } from '@/utils/geo';
import { CHOCO_COORDS } from '@/constants';

const categories = [
  { key: 'security', label: 'Seguridad', icon: Shield },
  { key: 'mobility', label: 'Movilidad', icon: Navigation },
  { key: 'tourism', label: 'Turismo', icon: Layers },
  { key: 'commerce', label: 'Comercio', icon: Store },
  { key: 'event', label: 'Eventos', icon: Calendar },
] as const;

type BottomSheetSnap = 'minimized' | 'compact' | 'expanded';

function mergeMarkers(base: MapMarker[], extra: MapMarker[]): MapMarker[] {
  const map = new Map<string, MapMarker>();
  for (const m of base) map.set(m.id, m);
  for (const m of extra) map.set(m.id, m);
  return Array.from(map.values());
}

export default function MapScreen() {
  const { colors, colorScheme, shadows } = useTheme();
  const injectedMarkers = useMapStore((s) => s.injectedMarkers);
  const focusMarker = useMapStore((s) => s.focusMarker);
  const consumeFocus = useMapStore((s) => s.consumeFocus);
  const consumeOpenRoutes = useMapStore((s) => s.consumeOpenRoutes);
  const addInjectedMarker = useMapStore((s) => s.addInjectedMarker);

  const [markers, setMarkers] = useState<MapMarker[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<MapMarker | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSuggestions, setSearchSuggestions] = useState<PlaceSearchHit[]>([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [userOrigin, setUserOrigin] = useState<RouteCoordinate | null>(null);
  const [dataSource, setDataSource] = useState<'api' | 'cache' | 'fallback'>('api');
  const [selectedRoute, setSelectedRoute] = useState<RouteOption | null>(null);
  const [bestRoutes, setBestRoutes] = useState<RouteOption[]>([]);
  const [mapRouteOptions, setMapRouteOptions] = useState<RouteOption[]>([]);
  const [routeSessionActive, setRouteSessionActive] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  const [originCoordinate, setOriginCoordinate] = useState<RouteCoordinate | null>(null);
  const [panelsVisible, setPanelsVisible] = useState(true);
  const [sheetSnap, setSheetSnap] = useState<BottomSheetSnap>('compact');
  const sheetSnapRef = useRef<BottomSheetSnap>('compact');

  useEffect(() => {
    sheetSnapRef.current = sheetSnap;
  }, [sheetSnap]);

  const setSheetSnapSafe = useCallback((next: BottomSheetSnap) => {
    sheetSnapRef.current = next;
    setSheetSnap(next);
  }, []);

  const sheetPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 6,
        onPanResponderRelease: (_, gesture) => {
          const current = sheetSnapRef.current;
          if (gesture.dy > 36) {
            setSheetSnapSafe(current === 'expanded' ? 'compact' : 'minimized');
            return;
          }
          if (gesture.dy < -36) {
            setSheetSnapSafe(current === 'minimized' ? 'compact' : 'expanded');
          }
        },
      }),
    [setSheetSnapSafe],
  );

  const allMarkers = useMemo(() => mergeMarkers(markers, injectedMarkers), [markers, injectedMarkers]);

  const loadPlaces = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const result = await placesService.getPlaces(forceRefresh);
      setMarkers(result.markers);
      setDataSource(result.fromApi ? 'api' : result.fromCache ? 'cache' : 'fallback');
    } catch {
      Alert.alert('Mapa', 'No se pudieron cargar ubicaciones. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPlaces();
  }, [loadPlaces]);

  const clearRouteSession = useCallback(() => {
    setRouteSessionActive(false);
    setBestRoutes([]);
    setMapRouteOptions([]);
    setSelectedRoute(null);
    setOriginCoordinate(null);
    setRouteLoading(false);
  }, []);

  const startRouteSession = useCallback(async (marker: MapMarker) => {
    setRouteLoading(true);
    setSelectedRoute(null);
    setBestRoutes([]);
    setMapRouteOptions([]);

    try {
      const origin = await getUserOrigin();
      setOriginCoordinate(origin);

      const options = await fetchRouteOptions(origin, {
        latitude: marker.latitude,
        longitude: marker.longitude,
      });

      const byMode = getBestRoutesByMode(options);
      const pool = byMode.length > 0 ? byMode : options;
      const recommended = getRecommendedRoute(pool);

      if (!recommended) {
        Alert.alert('Rutas', 'No se pudieron calcular rutas hacia este lugar. Intenta de nuevo.');
        return;
      }

      setMapRouteOptions(options.slice(0, 6));
      setBestRoutes(pool);
      setSelectedRoute(recommended);
      setRouteSessionActive(true);
      setPanelsVisible(false);
      notificationSuccess();
    } catch {
      Alert.alert('Rutas', 'No se pudieron trazar las rutas. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setRouteLoading(false);
    }
  }, []);

  const applyFocusedMarker = useCallback(async () => {
    const marker = consumeFocus();
    if (!marker) return;
    const openRoutes = consumeOpenRoutes();
    setSelectedMarker(marker);
    setSelectedCategory(marker.category);
    setSearchQuery('');
    setSearchSuggestions([]);
    setSearchFocused(false);
    setPanelsVisible(true);
    clearRouteSession();
    if (openRoutes) {
      await startRouteSession(marker);
    } else {
      notificationSuccess();
    }
  }, [consumeFocus, consumeOpenRoutes, clearRouteSession, startRouteSession]);

  useFocusEffect(
    useCallback(() => {
      applyFocusedMarker();
    }, [applyFocusedMarker]),
  );

  useEffect(() => {
    if (!focusMarker) return;
    applyFocusedMarker();
  }, [focusMarker, applyFocusedMarker]);

  useEffect(() => {
    getUserOrigin().then(setUserOrigin);
  }, []);

  useFocusEffect(
    useCallback(() => {
      getUserOrigin().then(setUserOrigin);
    }, []),
  );

  useEffect(() => {
    if (!searchFocused && searchQuery.trim().length === 0) {
      setSearchSuggestions([]);
      setSearchLoading(false);
      return;
    }

    const origin = userOrigin ?? {
      latitude: CHOCO_COORDS.latitude,
      longitude: CHOCO_COORDS.longitude,
    };

    const trimmed = searchQuery.trim();

    const localHits = placesService.filterNearbyPlaces(allMarkers, origin, trimmed, 10, selectedCategory);
    setSearchSuggestions(localHits);

    if (trimmed.length < 2) {
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    const timer = setTimeout(async () => {
      try {
        const results = await placesService.searchPlacesNear(trimmed, allMarkers, origin, selectedCategory);
        setSearchSuggestions(results);
      } finally {
        setSearchLoading(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [searchQuery, searchFocused, allMarkers, userOrigin, selectedCategory]);

  const trimmedSearchQuery = searchQuery.trim();
  const mapSearchActive = trimmedSearchQuery.length >= 1;

  const filteredMarkers = useMemo(() => {
    if (mapSearchActive) return searchSuggestions;
    return selectedCategory ? allMarkers.filter((m) => m.category === selectedCategory) : allMarkers;
  }, [allMarkers, selectedCategory, mapSearchActive, searchSuggestions]);

  useEffect(() => {
    if (!selectedMarker && filteredMarkers.length > 0) {
      setSelectedMarker(filteredMarkers[0]);
      return;
    }
    if (selectedMarker && !filteredMarkers.some((m) => m.id === selectedMarker.id)) {
      setSelectedMarker(filteredMarkers[0] ?? null);
    }
  }, [filteredMarkers, selectedMarker]);

  const handleMarkerPress = (marker: MapMarker) => {
    setSelectedMarker(marker);
    setSearchQuery('');
    setSearchSuggestions([]);
    setSearchFocused(false);
    clearRouteSession();
    setPanelsVisible(true);
    setSheetSnapSafe('compact');
  };

  const handleSearchResultSelect = useCallback(
    async (hit: PlaceSearchHit) => {
      addInjectedMarker(hit);
      setSelectedMarker(hit);
      setSelectedCategory(hit.category);
      setSearchQuery('');
      setSearchSuggestions([]);
      setSearchFocused(false);
      setSheetSnapSafe('minimized');
      await startRouteSession(hit);
    },
    [addInjectedMarker, startRouteSession, setSheetSnapSafe],
  );

  const traceRoutes = useCallback(async () => {
    if (!selectedMarker || routeLoading) return;
    await startRouteSession(selectedMarker);
  }, [selectedMarker, routeLoading, startRouteSession]);

  const handleSelectRoute = useCallback((route: RouteOption) => {
    setSelectedRoute(route);
    notificationSuccess();
  }, []);

  const handleCloseRouteSession = useCallback(() => {
    clearRouteSession();
    setPanelsVisible(true);
  }, [clearRouteSession]);

  const mapRoutes = useMemo(() => {
    if (!routeSessionActive || mapRouteOptions.length === 0) return [];
    return mapRouteOptions.map((route) => ({
      id: route.id,
      coordinates: route.coordinates,
      color: ROUTE_COLORS[route.mode],
      selected: route.id === selectedRoute?.id,
      label: `${route.label} · ${route.durationLabel}`,
    }));
  }, [mapRouteOptions, selectedRoute?.id, routeSessionActive]);

  const selectMarkerFromChip = (marker: MapMarker) => {
    setSelectedMarker(marker);
    clearRouteSession();
    setSheetSnapSafe('compact');
  };

  const handleRefresh = () => {
    notificationSuccess();
    loadPlaces(true);
  };

  const selectCategory = (key: string | null) => {
    setSearchQuery('');
    setSearchSuggestions([]);
    setSearchFocused(false);
    setSelectedCategory(key);
  };

  const showSearchDropdown =
    (searchFocused || trimmedSearchQuery.length > 0) &&
    (searchSuggestions.length > 0 || searchLoading || trimmedSearchQuery.length > 0);

  const searchDropdownTitle =
    trimmedSearchQuery.length === 0
      ? 'Cerca de ti'
      : selectedCategory
        ? `Relacionado con «${trimmedSearchQuery}» · ${categories.find((c) => c.key === selectedCategory)?.label ?? 'Filtro'}`
        : `Relacionado con «${trimmedSearchQuery}»`;

  const sourceLabel =
    dataSource === 'api'
      ? 'OpenStreetMap · datos en vivo'
      : dataSource === 'cache'
        ? 'OpenStreetMap · datos guardados'
        : 'Ubicaciones de referencia';

  return (
    <ScreenLayout edges={[]}>
      <View style={styles.container}>
        {!loading && (
          <IntelligentMap
            markers={filteredMarkers}
            colorScheme={colorScheme}
            selectedMarkerId={selectedMarker?.id}
            onMarkerPress={handleMarkerPress}
            routes={mapRoutes}
            originCoordinate={originCoordinate}
            routeFocusMode={routeSessionActive}
          />
        )}

        {loading && (
          <View style={[styles.loadingOverlay, { backgroundColor: colors.background }]}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[Typography.bodyMedium, { color: colors.textSecondary, marginTop: Spacing.md }]}>
              Cargando lugares reales de Quibdó…
            </Text>
          </View>
        )}

        {routeLoading ? (
          <View style={styles.routeLoadingPillWrap} pointerEvents="none">
            <View style={[styles.routeLoadingPill, { backgroundColor: 'rgba(15,23,42,0.9)' }]}>
              <ActivityIndicator size="small" color="#FFF" />
              <Text style={[Typography.labelMedium, { color: '#FFF', marginLeft: 8 }]}>
                Calculando ruta…
              </Text>
            </View>
          </View>
        ) : null}

        {routeSessionActive && selectedMarker && bestRoutes.length > 0 && !routeLoading ? (
          <BestRoutesBar
            destination={selectedMarker}
            routes={bestRoutes}
            routeCount={mapRouteOptions.length}
            selectedRouteId={selectedRoute?.id}
            onSelectRoute={handleSelectRoute}
            onClose={handleCloseRouteSession}
            onShowControls={() => setPanelsVisible(true)}
          />
        ) : null}

        {panelsVisible && !routeSessionActive ? (
          <>
            <View style={styles.header}>
              <GlassPanel colorScheme={colorScheme}>
                <View style={styles.headerRow}>
                  <View style={styles.headerTitleBlock}>
                    <Text style={[Typography.headlineMedium, { color: colors.text }]}>Mapa Inteligente</Text>
                    <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>{sourceLabel}</Text>
                  </View>
                  <View style={styles.headerActions}>
                    <Pressable
                      onPress={() => setPanelsVisible(false)}
                      style={[styles.iconBtn, { backgroundColor: colors.surface }]}
                      accessibilityLabel="Ocultar paneles del mapa"
                    >
                      <ChevronUp size={18} color={colors.text} />
                    </Pressable>
                    <Pressable
                      onPress={handleRefresh}
                      style={[styles.iconBtn, { backgroundColor: colors.surface }]}
                      disabled={refreshing}
                    >
                      {refreshing ? (
                        <ActivityIndicator size="small" color={colors.primary} />
                      ) : (
                        <RefreshCw size={18} color={colors.primary} />
                      )}
                    </Pressable>
                  </View>
                </View>

                <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Search size={18} color={colors.textMuted} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                    placeholder="Buscar lugares cerca de ti…"
                    placeholderTextColor={colors.textMuted}
                    style={[styles.searchInput, { color: colors.text }]}
                    returnKeyType="search"
                  />
                  {searchLoading ? <ActivityIndicator size="small" color={colors.primary} /> : null}
                </View>

                <View style={styles.filterGrid}>
                  <Pressable
                    onPress={() => selectCategory(null)}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: selectedCategory === null ? colors.primary : colors.surface,
                        borderColor: selectedCategory === null ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <MapIcon size={15} color={selectedCategory === null ? '#FFF' : colors.text} strokeWidth={2} />
                    <Text
                      style={[
                        Typography.labelMedium,
                        { color: selectedCategory === null ? '#FFF' : colors.text, marginLeft: 6 },
                      ]}
                    >
                      Todos
                    </Text>
                  </Pressable>
                  {categories.map(({ key, label, icon: Icon }) => {
                    const active = selectedCategory === key;
                    return (
                      <Pressable
                        key={key}
                        onPress={() => selectCategory(active ? null : key)}
                        style={[
                          styles.filterChip,
                          {
                            backgroundColor: active ? colors.primary : colors.surface,
                            borderColor: active ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Icon size={15} color={active ? '#FFF' : colors.text} strokeWidth={2} />
                        <Text
                          style={[Typography.labelMedium, { color: active ? '#FFF' : colors.text, marginLeft: 6 }]}
                          numberOfLines={1}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </GlassPanel>
            </View>

            {showSearchDropdown ? (
              <View style={[styles.searchResults, { backgroundColor: colors.card }]}>
                <Text style={[Typography.labelMedium, { color: colors.textMuted, paddingHorizontal: Spacing.sm, paddingBottom: Spacing.xs }]}>
                  {searchDropdownTitle}
                </Text>
                <ScrollView keyboardShouldPersistTaps="handled" nestedScrollEnabled>
                  {searchSuggestions.map((result) => (
                    <Pressable
                      key={result.id}
                      onPress={() => handleSearchResultSelect(result)}
                      style={styles.searchResultItem}
                    >
                      <View style={styles.searchResultRow}>
                        <View style={[styles.searchResultIcon, { backgroundColor: 'rgba(0,87,255,0.12)' }]}>
                          <Navigation size={16} color={colors.primary} />
                        </View>
                        <View style={styles.searchResultText}>
                          <Text style={[Typography.labelLarge, { color: colors.text }]}>{result.title}</Text>
                          <Text style={[Typography.bodySmall, { color: colors.textSecondary }]} numberOfLines={1}>
                            {result.address ?? result.description}
                          </Text>
                        </View>
                        <Text style={[Typography.labelMedium, { color: colors.primary }]}>
                          {formatDistanceKm(result.distanceKm)}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                  {searchLoading && searchSuggestions.length === 0 ? (
                    <View style={styles.searchLoadingRow}>
                      <ActivityIndicator size="small" color={colors.primary} />
                      <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginLeft: 8 }]}>
                        Buscando lugares…
                      </Text>
                    </View>
                  ) : null}
                  {!searchLoading && trimmedSearchQuery.length > 0 && searchSuggestions.length === 0 ? (
                    <View style={styles.searchEmptyRow}>
                      <Text style={[Typography.bodySmall, { color: colors.textSecondary, textAlign: 'center' }]}>
                        No hay lugares relacionados con «{trimmedSearchQuery}».
                      </Text>
                      {selectedCategory ? (
                        <Text style={[Typography.labelMedium, { color: colors.textMuted, textAlign: 'center', marginTop: 4 }]}>
                          Prueba otro término o quita el filtro de categoría.
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                </ScrollView>
              </View>
            ) : null}

            {selectedMarker && !routeSessionActive ? (
              <View style={styles.bottomSheetWrap}>
                <View
                  style={[
                    styles.bottomPanel,
                    sheetSnap === 'minimized' && styles.bottomPanelMinimized,
                    { backgroundColor: colors.card },
                    shadows.lg,
                  ]}
                >
                  <View
                    {...sheetPanResponder.panHandlers}
                    style={styles.sheetHandleWrap}
                    accessibilityRole="adjustable"
                    accessibilityLabel="Arrastra para cambiar el tamaño del panel"
                  >
                    <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
                  </View>

                  {sheetSnap === 'minimized' ? (
                    <View style={styles.minimizedRow}>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[Typography.titleMedium, { color: colors.text }]} numberOfLines={1}>
                          {selectedMarker.title}
                        </Text>
                        <Text style={[Typography.bodySmall, { color: colors.textMuted }]} numberOfLines={1}>
                          {filteredMarkers.length} ubicaciones ·{' '}
                          {selectedMarker.source === 'osm' ? 'OSM' : 'Referencia'}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => setSheetSnapSafe('compact')}
                        style={[styles.bottomHideBtn, { backgroundColor: colors.surface, position: 'relative' }]}
                        accessibilityLabel="Expandir panel"
                      >
                        <ChevronUp size={16} color={colors.primary} />
                      </Pressable>
                      <Pressable
                        onPress={traceRoutes}
                        disabled={routeLoading}
                        style={[styles.minimizedRouteBtn, { backgroundColor: colors.primary }]}
                      >
                        {routeLoading ? (
                          <ActivityIndicator size="small" color="#FFF" />
                        ) : (
                          <Route size={16} color="#FFF" />
                        )}
                      </Pressable>
                    </View>
                  ) : (
                    <>
                      <View style={styles.bottomHeaderRow}>
                        <Text style={[Typography.labelMedium, { color: colors.textMuted, textAlign: 'center' }]}>
                          {filteredMarkers.length} ubicaciones · {selectedMarker.source === 'osm' ? 'OSM' : 'Referencia'}
                        </Text>
                        <Pressable
                          onPress={() => setSheetSnapSafe('minimized')}
                          style={[styles.bottomHideBtn, { backgroundColor: colors.surface }]}
                          accessibilityLabel="Minimizar panel"
                        >
                          <ChevronDown size={16} color={colors.textMuted} />
                        </Pressable>
                      </View>

                      {sheetSnap === 'compact' ? (
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={styles.markerChipRow}
                        >
                          {filteredMarkers.slice(0, 12).map((marker) => {
                            const active = selectedMarker.id === marker.id;
                            return (
                              <Pressable
                                key={marker.id}
                                onPress={() => selectMarkerFromChip(marker)}
                                style={[
                                  styles.markerChip,
                                  {
                                    backgroundColor: active ? colors.primary : colors.surface,
                                    borderColor: active ? colors.primary : colors.border,
                                  },
                                ]}
                              >
                                <Text
                                  style={[Typography.labelMedium, { color: active ? '#FFF' : colors.text }]}
                                  numberOfLines={1}
                                >
                                  {marker.title}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </ScrollView>
                      ) : null}

                      <View
                        style={[
                          styles.placeInfo,
                          sheetSnap === 'compact' && styles.placeInfoCompact,
                          { borderTopColor: colors.border },
                        ]}
                      >
                        <View style={[styles.placeBadge, { backgroundColor: 'rgba(0,87,255,0.12)' }]}>
                          <Text style={[Typography.labelMedium, { color: colors.primary }]}>
                            {categories.find((c) => c.key === selectedMarker.category)?.label ?? 'Lugar'}
                          </Text>
                        </View>
                        <Text
                          style={[
                            sheetSnap === 'compact' ? Typography.titleMedium : Typography.headlineMedium,
                            { color: colors.text, textAlign: 'center', marginTop: Spacing.sm },
                          ]}
                          numberOfLines={sheetSnap === 'compact' ? 2 : 3}
                        >
                          {selectedMarker.title}
                        </Text>
                        {sheetSnap === 'expanded' ? (
                          <>
                            <Text
                              style={[
                                Typography.bodyMedium,
                                { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.sm, lineHeight: 22 },
                              ]}
                            >
                              {selectedMarker.description}
                            </Text>
                            {selectedMarker.address ? (
                              <Text
                                style={[
                                  Typography.bodySmall,
                                  { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.sm },
                                ]}
                              >
                                {selectedMarker.address}
                              </Text>
                            ) : null}
                            <Text
                              style={[
                                Typography.labelMedium,
                                { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.xs },
                              ]}
                            >
                              {selectedMarker.latitude.toFixed(5)}, {selectedMarker.longitude.toFixed(5)}
                            </Text>
                          </>
                        ) : (
                          <Pressable onPress={() => setSheetSnapSafe('expanded')} style={{ marginTop: Spacing.sm }}>
                            <Text style={[Typography.labelMedium, { color: colors.primary, textAlign: 'center' }]}>
                              Ver más detalles
                            </Text>
                          </Pressable>
                        )}
                      </View>

                      {sheetSnap === 'expanded' ? (
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={[styles.markerChipRow, { marginTop: Spacing.sm }]}
                        >
                          {filteredMarkers.slice(0, 12).map((marker) => {
                            const active = selectedMarker.id === marker.id;
                            return (
                              <Pressable
                                key={marker.id}
                                onPress={() => selectMarkerFromChip(marker)}
                                style={[
                                  styles.markerChip,
                                  {
                                    backgroundColor: active ? colors.primary : colors.surface,
                                    borderColor: active ? colors.primary : colors.border,
                                  },
                                ]}
                              >
                                <Text
                                  style={[Typography.labelMedium, { color: active ? '#FFF' : colors.text }]}
                                  numberOfLines={1}
                                >
                                  {marker.title}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </ScrollView>
                      ) : null}

                      <Pressable
                        onPress={traceRoutes}
                        disabled={routeLoading}
                        style={[
                          styles.directionsBtn,
                          sheetSnap === 'compact' && styles.directionsBtnCompact,
                          { backgroundColor: colors.primary, opacity: routeLoading ? 0.7 : 1 },
                        ]}
                      >
                        {routeLoading ? (
                          <ActivityIndicator size="small" color="#FFF" />
                        ) : (
                          <Route size={18} color="#FFF" />
                        )}
                        <Text style={[Typography.labelLarge, { color: '#FFF', marginLeft: 8 }]}>
                          {routeLoading ? 'Trazando rutas…' : 'Trazar rutas aquí'}
                        </Text>
                      </Pressable>
                    </>
                  )}
                </View>
              </View>
            ) : null}
          </>
        ) : panelsVisible && routeSessionActive ? (
          <View style={styles.header}>
            <GlassPanel colorScheme={colorScheme}>
              <View style={styles.headerRow}>
                <View style={styles.headerTitleBlock}>
                  <Text style={[Typography.headlineMedium, { color: colors.text }]}>Mapa Inteligente</Text>
                  <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>{sourceLabel}</Text>
                </View>
                <Pressable
                  onPress={() => setPanelsVisible(false)}
                  style={[styles.iconBtn, { backgroundColor: colors.surface }]}
                  accessibilityLabel="Ocultar controles"
                >
                  <ChevronUp size={18} color={colors.text} />
                </Pressable>
              </View>

              <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Search size={18} color={colors.textMuted} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  placeholder="Buscar lugares cerca de ti…"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.searchInput, { color: colors.text }]}
                  returnKeyType="search"
                />
              </View>
            </GlassPanel>
          </View>
        ) : !routeSessionActive ? (
          <Pressable
            onPress={() => setPanelsVisible(true)}
            style={[styles.showPanelsFab, { backgroundColor: colors.card }]}
            accessibilityLabel="Mostrar paneles del mapa"
          >
            <ChevronDown size={18} color={colors.primary} />
            <Text style={[Typography.labelLarge, { color: colors.primary, marginLeft: 6 }]}>
              Mostrar mapa inteligente
            </Text>
          </Pressable>
        ) : null}
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  header: {
    position: 'absolute',
    top: 52,
    left: Spacing.lg,
    right: Spacing.lg,
    zIndex: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  headerTitleBlock: { flex: 1, paddingRight: Spacing.sm },
  headerActions: { flexDirection: 'row', gap: Spacing.xs },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  searchInput: { flex: 1, marginLeft: Spacing.sm, fontFamily: 'Inter_400Regular', fontSize: 14 },
  filterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    justifyContent: 'space-between',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    minWidth: '30%',
    flexGrow: 1,
    maxWidth: '48%',
  },
  searchResults: {
    position: 'absolute',
    top: 280,
    left: Spacing.lg,
    right: Spacing.lg,
    borderRadius: BorderRadius.lg,
    padding: Spacing.sm,
    zIndex: 3,
    maxHeight: 260,
  },
  searchResultItem: {
    padding: Spacing.sm,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(148,163,184,0.2)',
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  searchResultIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchResultText: {
    flex: 1,
    minWidth: 0,
  },
  searchLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
  },
  searchEmptyRow: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  bottomSheetWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 64,
    alignItems: 'center',
    zIndex: 2,
    paddingHorizontal: Spacing.lg,
  },
  bottomPanel: {
    width: '100%',
    maxWidth: 420,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.xs,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
  },
  bottomPanelMinimized: {
    paddingBottom: Spacing.sm,
  },
  sheetHandleWrap: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    marginHorizontal: -Spacing.md,
  },
  sheetHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
  },
  minimizedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  minimizedRouteBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomHeaderRow: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
    marginBottom: Spacing.sm,
  },
  bottomHideBtn: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerChipRow: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.xs,
    gap: Spacing.sm,
  },
  markerChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    maxWidth: 160,
  },
  placeInfo: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    marginTop: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  placeInfoCompact: {
    paddingVertical: Spacing.sm,
    marginTop: Spacing.xs,
  },
  placeBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  directionsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.full,
  },
  directionsBtnCompact: {
    marginTop: Spacing.xs,
    paddingVertical: Spacing.sm,
  },
  routeActiveHint: {
    marginTop: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  routeLoadingPillWrap: {
    position: 'absolute',
    top: 52,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 4,
  },
  routeLoadingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  showPanelsFab: {
    position: 'absolute',
    top: 56,
    alignSelf: 'center',
    left: '15%',
    right: '15%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.full,
    zIndex: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
});
