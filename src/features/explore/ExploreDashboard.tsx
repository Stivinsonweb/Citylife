import React, { useCallback, useMemo, useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Text, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from 'lucide-react-native';
import { router, Href } from 'expo-router';
import { ScreenLayout } from '@/components/layouts/ScreenLayout';
import { SectionHeader } from '@/components/common/SectionHeader';
import { HeroBanner } from '@/components/cards/HeroBanner';
import { QuickAccessGrid } from '@/components/cards/QuickAccessGrid';
import { AlertCard } from '@/components/cards/AlertCard';
import { TourismCard } from '@/components/cards/TourismCard';
import { BusinessCard } from '@/components/cards/BusinessCard';
import { EventCard } from '@/components/cards/EventCard';
import { ActivityItem } from '@/components/cards/ActivityItem';
import { ExploreSearchBar } from '@/components/explore/ExploreSearchBar';
import { useTheme, useChocoImages, useChocoBusinesses, useChocoEvents, useRegion } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { Images } from '@/constants/images';
import { getRegionalExploreCategories } from '@/constants/regions';
import { chocoImageService } from '@/services/chocoImageService';
import { navigateToMapWithRoutes, tourismSpotToMarker, productToMarker } from '@/utils/mapNavigation';
import { CreateEventModal } from '@/components/explore/CreateEventModal';
import { CreateTourismModal } from '@/components/explore/CreateTourismModal';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { useAuthStore } from '@/store';
import { useEventsStore } from '@/store/eventsStore';
import { useTourismStore } from '@/store/tourismStore';
import { tourismListingService } from '@/services/tourismListingService';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { isFoodBusiness, isFoodProduct, sortByDistance } from '@/utils/geo';
import { MARKETPLACE_PRODUCTS } from '@/data/modulesData';
import { showAlert } from '@/utils/feedback';
import { notificationSuccess } from '@/utils/haptics';
import {
  buildExploreSearchIndex,
  filterExploreItems,
  getExploreSearchTypeLabel,
  ExploreSearchItem,
} from '@/utils/exploreSearch';
import {
  HERO_BANNER,
  QUICK_ACCESSES,
  URBAN_ALERTS,
  TOURISM_SPOTS,
  FEATURED_BUSINESSES,
  RECENT_ACTIVITIES,
} from '@/data/mockData';
import { chocoDataService } from '@/services/chocoDataService';

const CARD_WIDTH = (Dimensions.get('window').width - 52) / 2;

export const ExploreDashboard: React.FC = () => {
  const { colors, shadows } = useTheme();
  const { region, refresh, latitude, longitude } = useRegion();
  const user = useAuthStore((s) => s.user);
  const { requireAuth } = useRequireAuth();
  const createEvent = useEventsStore((s) => s.createEvent);
  const hydrateEvents = useEventsStore((s) => s.hydrate);
  const createTourism = useTourismStore((s) => s.createListing);
  const tourismListings = useTourismStore((s) => s.listings);
  const hydrateTourism = useTourismStore((s) => s.hydrate);
  const [searchQuery, setSearchQuery] = useState('');
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [tourismModalOpen, setTourismModalOpen] = useState(false);

  const userTourismSpots = useMemo(
    () => tourismListings.map((l) => tourismListingService.toTourismSpot(l, latitude, longitude)),
    [tourismListings, latitude, longitude],
  );

  useEffect(() => {
    refresh().catch(() => undefined);
    hydrateTourism();
    hydrateEvents();
  }, [refresh, hydrateTourism, hydrateEvents]);

  const { images: tourismImages } = useChocoImages('tourism');
  const { images: commerceImages } = useChocoImages('commerce');
  const { businesses: scrapedBusinesses } = useChocoBusinesses();
  const { events: scrapedEvents, refresh: refreshEvents } = useChocoEvents();

  const openModule = useCallback((route: string) => router.push(route as Href), []);

  const openBusinessOnMap = useCallback(
    (id: string) => {
      const biz = scrapedBusinesses.find((b) => b.id === id);
      if (biz) navigateToMapWithRoutes(chocoDataService.businessToMarker(biz));
    },
    [scrapedBusinesses],
  );

  const openEventOnMap = useCallback(
    (id: string) => {
      const ev = scrapedEvents.find((e) => e.id === id);
      if (ev) navigateToMapWithRoutes(chocoDataService.eventToMarker(ev));
    },
    [scrapedEvents],
  );

  const tourismSpots = useMemo(
    () =>
      [...userTourismSpots, ...TOURISM_SPOTS.map((spot, i) => ({
        ...spot,
        image: chocoImageService.resolveImage(tourismImages[i]?.url ?? spot.image, 'tourism', i),
        location: spot.location || region.city,
      }))],
    [tourismImages, region.city, userTourismSpots],
  );

  const openTourismOnMap = useCallback((spot: (typeof tourismSpots)[number]) => {
    navigateToMapWithRoutes(tourismSpotToMarker(spot));
  }, []);

  const exploreCategories = useMemo(() => getRegionalExploreCategories(region), [region]);

  const businesses = useMemo(() => {
    if (scrapedBusinesses.length > 0) return scrapedBusinesses;
    return FEATURED_BUSINESSES.map((b, i) => ({
      ...b,
      image: chocoImageService.resolveImage(commerceImages[i]?.url ?? b.image, 'commerce', i),
      latitude: 5.6944 + i * 0.002,
      longitude: -76.6581 - i * 0.001,
      markerId: `fallback-biz-${b.id}`,
    }));
  }, [scrapedBusinesses, commerceImages]);

  const nearestFoodBusinesses = useMemo(() => {
    const foodBiz = businesses.filter((b) => isFoodBusiness(b.category, b.name)) as Array<
      (typeof businesses)[0] & { latitude: number; longitude: number }
    >;
    return sortByDistance(foodBiz, latitude, longitude).slice(0, 5);
  }, [businesses, latitude, longitude]);

  const nearestFoodProducts = useMemo(() => {
    const foods = MARKETPLACE_PRODUCTS.filter((p) => isFoodProduct(p.category, p.name) && p.latitude && p.longitude);
    return sortByDistance(
      foods as Array<(typeof foods)[0] & { latitude: number; longitude: number }>,
      latitude,
      longitude,
    ).slice(0, 4);
  }, [latitude, longitude]);

  const searchIndex = useMemo(
    () =>
      buildExploreSearchIndex({
        categories: exploreCategories,
        quickAccess: QUICK_ACCESSES,
        tourismSpots,
        businesses,
        events: scrapedEvents,
        alerts: URBAN_ALERTS,
        activities: RECENT_ACTIVITIES,
      }),
    [exploreCategories, tourismSpots, businesses, scrapedEvents],
  );

  const searchResults = useMemo(
    () => filterExploreItems(searchIndex, searchQuery),
    [searchIndex, searchQuery],
  );

  const isSearching = searchQuery.trim().length > 0;

  const handleSearchResultPress = useCallback(
    (item: ExploreSearchItem) => {
      if (item.type === 'business' && item.entityId) {
        openBusinessOnMap(item.entityId);
        return;
      }
      if (item.type === 'event' && item.entityId) {
        openEventOnMap(item.entityId);
        return;
      }
      if (item.type === 'tourism' && item.entityId) {
        const spot = tourismSpots.find((s) => s.id === item.entityId);
        if (spot) openTourismOnMap(spot);
        return;
      }
      if (item.route) openModule(item.route);
    },
    [openBusinessOnMap, openEventOnMap, openTourismOnMap, openModule, tourismSpots],
  );

  const groupedResults = useMemo(() => {
    const groups: Partial<Record<ExploreSearchItem['type'], ExploreSearchItem[]>> = {};
    searchResults.forEach((item) => {
      if (!groups[item.type]) groups[item.type] = [];
      groups[item.type]!.push(item);
    });
    return groups;
  }, [searchResults]);

  return (
    <ScreenLayout scrollable>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Image source={Images.logo} style={styles.logo} contentFit="contain" />
          <View style={{ flex: 1 }}>
            <Text style={[Typography.displayMedium, { color: colors.text }]}>Explorar</Text>
            <Text style={[Typography.bodyMedium, { color: colors.textSecondary, marginTop: 4 }]}>
              Descubre servicios, lugares y eventos en {region.city}
            </Text>
          </View>
        </View>
        <ExploreSearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={`Buscar en ${region.city}…`}
          onClear={() => undefined}
        />
      </View>

      {isSearching ? (
        <View style={styles.results}>
          {searchResults.length === 0 ? (
            <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.xl }]}>
              No encontramos resultados para "{searchQuery.trim()}".
            </Text>
          ) : (
            <>
              <Text style={[Typography.labelLarge, { color: colors.textSecondary, marginBottom: Spacing.md, paddingHorizontal: Spacing.xl }]}>
                {searchResults.length} resultado{searchResults.length === 1 ? '' : 's'}
              </Text>
              {(Object.keys(groupedResults) as ExploreSearchItem['type'][]).map((type) => (
                <View key={type} style={styles.resultGroup}>
                  <Text style={[Typography.titleMedium, { color: colors.text, paddingHorizontal: Spacing.xl, marginBottom: Spacing.sm }]}>
                    {getExploreSearchTypeLabel(type)}
                  </Text>
                  {groupedResults[type]!.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => handleSearchResultPress(item)}
                      style={({ pressed }) => [
                        styles.resultRow,
                        { backgroundColor: colors.card, opacity: pressed ? 0.9 : 1 },
                        shadows.sm,
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[Typography.titleMedium, { color: colors.text }]}>{item.title}</Text>
                        <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginTop: 2 }]} numberOfLines={2}>
                          {item.subtitle}
                        </Text>
                      </View>
                      {item.route || item.entityId ? (
                        <ChevronRight size={20} color={colors.textMuted} />
                      ) : null}
                    </Pressable>
                  ))}
                </View>
              ))}
            </>
          )}
        </View>
      ) : (
        <>
          <View style={styles.actionRow}>
            <PrimaryButton
              label="Crear evento"
              onPress={() => {
                if (!requireAuth('crear eventos')) return;
                setEventModalOpen(true);
              }}
              style={styles.actionBtn}
            />
            <PrimaryButton
              label="Publicar turismo"
              variant="outline"
              onPress={() => {
                if (!requireAuth('publicar turismo')) return;
                setTourismModalOpen(true);
              }}
              style={styles.actionBtn}
            />
          </View>

          <HeroBanner {...HERO_BANNER} onPress={() => openModule('/(modules)/turismo')} />

          <SectionHeader title="Accesos rápidos" />
          <QuickAccessGrid items={QUICK_ACCESSES} onPress={(item) => openModule(item.route)} />

          <SectionHeader title="Alertas urbanas" actionLabel="Ver todas" onAction={() => openModule('/(modules)/seguridad')} />
          {URBAN_ALERTS.map((alert) => (
            <AlertCard key={alert.id} alert={alert} />
          ))}

          <SectionHeader title="Turismo recomendado" actionLabel="Explorar" onAction={() => openModule('/(modules)/turismo')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontal}>
            {tourismSpots.map((spot) => (
              <TourismCard key={spot.id} spot={spot} onPress={() => openTourismOnMap(spot)} />
            ))}
          </ScrollView>

          <SectionHeader title="Comidas más cercanas" actionLabel="Marketplace" onAction={() => openModule('/(modules)/marketplace')} />
          {nearestFoodProducts.map((product) => (
            <Pressable
              key={product.id}
              onPress={() => navigateToMapWithRoutes(productToMarker(product))}
              style={({ pressed }) => [
                styles.foodRow,
                { backgroundColor: colors.card, opacity: pressed ? 0.92 : 1 },
                shadows.sm,
              ]}
            >
              <Text style={[Typography.titleMedium, { color: colors.text, flex: 1 }]}>{product.name}</Text>
              <Text style={[Typography.labelMedium, { color: colors.primary }]}>Rutas →</Text>
            </Pressable>
          ))}
          {nearestFoodBusinesses.map((business) => (
            <BusinessCard key={`food-${business.id}`} business={business} onPress={() => openBusinessOnMap(business.id)} />
          ))}

          <SectionHeader title="Comercios destacados" />
          {businesses.map((business) => (
            <BusinessCard key={business.id} business={business} onPress={() => openBusinessOnMap(business.id)} />
          ))}

          <SectionHeader title="Eventos cercanos" actionLabel="Calendario" onAction={() => openModule('/(modules)/eventos')} />
          {scrapedEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onPress={() => openEventOnMap(event.id)}
              onLocationPress={() => openEventOnMap(event.id)}
            />
          ))}

          <SectionHeader title="Actividad reciente" />
          {RECENT_ACTIVITIES.map((activity) => (
            <ActivityItem key={activity.id} activity={activity} />
          ))}

          <SectionHeader title="Categorías" />
          <View style={styles.grid}>
            {exploreCategories.map((category) => (
              <Pressable
                key={category.id}
                onPress={() => openModule(category.route)}
                style={({ pressed }) => [styles.card, { opacity: pressed ? 0.95 : 1 }, shadows.md]}
              >
                <Image source={{ uri: category.image }} style={styles.cardImage} contentFit="cover" />
                <LinearGradient colors={['transparent', 'rgba(15, 23, 42, 0.9)']} style={styles.cardGradient} />
                <View style={styles.cardContent}>
                  <Text style={[Typography.titleMedium, { color: '#FFF' }]} numberOfLines={2}>
                    {category.title}
                  </Text>
                  <Text style={[Typography.bodySmall, { color: 'rgba(255,255,255,0.7)', marginTop: 4 }]} numberOfLines={2}>
                    {category.subtitle}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        </>
      )}

      <View style={{ height: 100 }} />

      <CreateEventModal
        visible={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        onSubmit={async (payload) => {
          if (!user) return;
          await createEvent(payload, {
            id: user.id,
            name: user.name,
            avatar: user.avatar,
            city: user.city,
          });
          await refreshEvents();
          notificationSuccess();
          showAlert(
            'Evento publicado',
            'Tu evento aparece en Explorar, en el feed de publicaciones y en el mapa.',
          );
        }}
      />
      <CreateTourismModal
        visible={tourismModalOpen}
        onClose={() => setTourismModalOpen(false)}
        onSubmit={async (payload) => {
          if (!user) return;
          await createTourism(payload, user);
          notificationSuccess();
          showAlert('Publicado', 'Tu lugar turístico ya está visible para la comunidad.');
        }}
      />
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  header: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, marginBottom: Spacing.lg },
  titleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.lg },
  logo: { width: 48, height: 48, marginRight: Spacing.md },
  results: { paddingBottom: Spacing.lg },
  resultGroup: { marginBottom: Spacing.lg },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
  },
  horizontal: { paddingLeft: 20, paddingRight: 4, paddingBottom: 8 },
  actionRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  actionBtn: { flex: 1 },
  foodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  card: {
    width: CARD_WIDTH,
    height: 180,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
  },
  cardImage: { ...StyleSheet.absoluteFillObject },
  cardGradient: { ...StyleSheet.absoluteFillObject },
  cardContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: Spacing.md,
  },
});
