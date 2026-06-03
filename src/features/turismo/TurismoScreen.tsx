import React, { useMemo, useCallback, useEffect, useState } from 'react';

import { View, StyleSheet, ScrollView, ActivityIndicator, Text } from 'react-native';

import { ModuleScreen } from '@/components/layouts/ModuleScreen';

import { TourismCard } from '@/components/cards/TourismCard';

import { EventCard } from '@/components/cards/EventCard';

import { SectionHeader } from '@/components/common/SectionHeader';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';

import { CreateTourismModal } from '@/components/explore/CreateTourismModal';

import { ChocoEventsSlider } from '@/features/turismo/ChocoEventsSlider';

import { useChocoImages, useChocoEvents, useTheme, useRegion } from '@/hooks';

import { useAuthStore } from '@/store';

import { useTourismStore } from '@/store/tourismStore';
import { tourismListingService } from '@/services/tourismListingService';

import { useRequireAuth } from '@/hooks/useRequireAuth';

import { Typography, Spacing } from '@/theme';

import { TOURISM_SPOTS } from '@/data/mockData';

import { chocoDataService } from '@/services/chocoDataService';

import { chocoImageService } from '@/services/chocoImageService';

import { navigateToMapWithRoutes, tourismSpotToMarker } from '@/utils/mapNavigation';

import { showAlert } from '@/utils/feedback';

import { notificationSuccess } from '@/utils/haptics';



export const TurismoScreen: React.FC = () => {

  const { colors } = useTheme();

  const { region, refresh, latitude, longitude } = useRegion();

  const user = useAuthStore((s) => s.user);

  const { requireAuth } = useRequireAuth();

  const createListing = useTourismStore((s) => s.createListing);
  const tourismListings = useTourismStore((s) => s.listings);
  const hydrateTourism = useTourismStore((s) => s.hydrate);
  const [modalOpen, setModalOpen] = useState(false);

  const userSpots = useMemo(
    () => tourismListings.map((l) => tourismListingService.toTourismSpot(l, latitude, longitude)),
    [tourismListings, latitude, longitude],
  );



  useEffect(() => {

    refresh().catch(() => undefined);

    hydrateTourism();

  }, [refresh, hydrateTourism]);



  const { images } = useChocoImages('tourism');

  const { upcoming, past, loading } = useChocoEvents();



  const spots = useMemo(

    () =>

      [...userSpots, ...TOURISM_SPOTS.map((spot, i) => ({

        ...spot,

        image: chocoImageService.resolveImage(images[i]?.url ?? spot.image, 'tourism', i),

      }))],

    [images, userSpots],

  );



  const openEventOnMap = useCallback((id: string) => {

    const event = [...upcoming, ...past].find((e) => e.id === id);

    if (event) navigateToMapWithRoutes(chocoDataService.eventToMarker(event));

  }, [upcoming, past]);



  const openSpotOnMap = useCallback((spot: (typeof spots)[number]) => {

    navigateToMapWithRoutes(tourismSpotToMarker(spot));

  }, []);



  return (

    <ModuleScreen title={`Turismo · ${region.city}`} subtitle={`Eventos, cultura y destinos · ${region.department}`}>

      <PrimaryButton

        label="Publicar hotel o lugar"

        onPress={() => {

          if (!requireAuth('publicar turismo')) return;

          setModalOpen(true);

        }}

      />

      <View style={{ height: Spacing.md }} />

      <ChocoEventsSlider height={220} />



      <SectionHeader title="Próximos eventos" />

      {loading && upcoming.length === 0 ? (

        <View style={styles.loading}>

          <ActivityIndicator color={colors.primary} size="small" />

          <Text style={[Typography.bodySmall, { color: colors.textMuted, marginTop: Spacing.sm }]}>

            Consultando festivales y actividades en {region.city}…

          </Text>

        </View>

      ) : upcoming.length === 0 ? (

        <Text style={[Typography.bodyMedium, styles.empty, { color: colors.textMuted }]}>

          No hay eventos próximos registrados. Revisa eventos anteriores abajo.

        </Text>

      ) : (

        upcoming.map((event) => (

          <EventCard

            key={event.id}

            event={event}

            onPress={() => openEventOnMap(event.id)}

            onLocationPress={() => openEventOnMap(event.id)}

          />

        ))

      )}



      <SectionHeader title="Eventos anteriores" />

      {past.slice(0, 6).map((event) => (

        <EventCard

          key={event.id}

          event={event}

          onPress={() => openEventOnMap(event.id)}

          onLocationPress={() => openEventOnMap(event.id)}

        />

      ))}



      <SectionHeader title="Destinos turísticos" />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.list}>

        {spots.map((spot) => (

          <TourismCard key={spot.id} spot={spot} onPress={() => openSpotOnMap(spot)} />

        ))}

      </ScrollView>

      <View style={{ height: Spacing.xl }} />



      <CreateTourismModal

        visible={modalOpen}

        onClose={() => setModalOpen(false)}

        onSubmit={async (payload) => {

          if (!user) return;

          await createListing(payload, user);

          notificationSuccess();

          showAlert('Publicado', 'Tu recomendación turística ya está visible.');

        }}

      />

    </ModuleScreen>

  );

};



const styles = StyleSheet.create({

  list: { paddingLeft: Spacing.xl, paddingRight: 4 },

  loading: { alignItems: 'center', paddingVertical: Spacing.lg },

  empty: { textAlign: 'center', marginHorizontal: Spacing.xl, marginBottom: Spacing.lg },

});


