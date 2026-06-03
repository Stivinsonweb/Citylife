import React, { useCallback, useState } from 'react';

import { View, StyleSheet } from 'react-native';

import { ModuleScreen } from '@/components/layouts/ModuleScreen';

import { EventCard } from '@/components/cards/EventCard';

import { SectionHeader } from '@/components/common/SectionHeader';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';

import { CreateEventModal } from '@/components/explore/CreateEventModal';

import { useChocoEvents } from '@/hooks';

import { useAuthStore } from '@/store';

import { useEventsStore } from '@/store/eventsStore';

import { useRequireAuth } from '@/hooks/useRequireAuth';

import { Spacing } from '@/theme';

import { chocoDataService } from '@/services/chocoDataService';

import { navigateToMapWithRoutes } from '@/utils/mapNavigation';

import { router, Href } from 'expo-router';

import { MODULE_ROUTES } from '@/constants/routes';

import { showAlert } from '@/utils/feedback';

import { notificationSuccess } from '@/utils/haptics';



export const EventosScreen: React.FC = () => {

  const { upcoming, past, refresh } = useChocoEvents();

  const user = useAuthStore((s) => s.user);

  const createEvent = useEventsStore((s) => s.createEvent);

  const { requireAuth } = useRequireAuth();

  const [modalOpen, setModalOpen] = useState(false);



  const openOnMap = (id: string) => {

    const event = [...upcoming, ...past].find((e) => e.id === id);

    if (event) navigateToMapWithRoutes(chocoDataService.eventToMarker(event));

  };



  return (

    <ModuleScreen title="Eventos" subtitle="Calendario cultural del Chocó">

      <PrimaryButton

        label="Crear evento"

        onPress={() => {

          if (!requireAuth('crear eventos')) return;

          setModalOpen(true);

        }}

      />

      <View style={{ height: Spacing.sm }} />

      <PrimaryButton

        label="Ver eventos con imágenes en Turismo"

        variant="outline"

        onPress={() => router.push(MODULE_ROUTES.turismo as Href)}

      />

      <View style={{ height: Spacing.lg }} />

      <SectionHeader title="Próximos eventos" />

      {upcoming.map((event) => (

        <EventCard

          key={event.id}

          event={event}

          onPress={() => openOnMap(event.id)}

          onLocationPress={() => openOnMap(event.id)}

        />

      ))}

      <SectionHeader title="Eventos anteriores" />

      {past.map((event) => (

        <EventCard

          key={event.id}

          event={event}

          onPress={() => openOnMap(event.id)}

          onLocationPress={() => openOnMap(event.id)}

        />

      ))}

      <View style={{ height: Spacing.xl }} />



      <CreateEventModal

        visible={modalOpen}

        onClose={() => setModalOpen(false)}

        onSubmit={async (payload) => {

          if (!user) return;

          await createEvent(payload, {
            id: user.id,
            name: user.name,
            avatar: user.avatar,
            city: user.city,
          });

          await refresh();

          notificationSuccess();

          showAlert(
            'Evento publicado',
            'Tu evento aparece en Explorar, en el feed de publicaciones y en el mapa.',
          );

        }}

      />

    </ModuleScreen>

  );

};



const styles = StyleSheet.create({});


