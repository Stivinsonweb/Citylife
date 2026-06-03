import React, { useEffect } from 'react';

import { View, Text, StyleSheet, Pressable, FlatList } from 'react-native';

import { Bell, Calendar, CreditCard, Info, Shield, Trash2 } from 'lucide-react-native';

import { router, Href } from 'expo-router';

import { ModuleScreen } from '@/components/layouts/ModuleScreen';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';

import { useTheme } from '@/hooks';

import { useNotificationStore } from '@/store';

import { Typography, BorderRadius, Spacing } from '@/theme';

import { AppNotification } from '@/data/notificationsData';

import { MODULE_ROUTES } from '@/constants/routes';



const iconMap = {

  info: Info,

  alert: Bell,

  event: Calendar,

  payment: CreditCard,

  security: Shield,

};



const routeByType: Partial<Record<AppNotification['type'], string>> = {

  payment: MODULE_ROUTES.wallet,

  event: MODULE_ROUTES.eventos,

  security: MODULE_ROUTES.seguridad,

  alert: MODULE_ROUTES.mapTab,

  info: MODULE_ROUTES.marketplace,

};



export const NotificacionesScreen: React.FC = () => {

  const { colors, shadows } = useTheme();

  const notifications = useNotificationStore((s) => s.notifications);

  const markAsRead = useNotificationStore((s) => s.markAsRead);

  const markAllRead = useNotificationStore((s) => s.markAllRead);

  const deleteNotification = useNotificationStore((s) => s.deleteNotification);

  const hydrate = useNotificationStore((s) => s.hydrate);



  useEffect(() => {

    hydrate();

  }, [hydrate]);



  const handlePress = async (item: AppNotification) => {

    await markAsRead(item.id);

    const route = routeByType[item.type];

    if (route) router.push(route as Href);

  };



  const renderItem = ({ item }: { item: AppNotification }) => {

    const Icon = iconMap[item.type];

    return (

      <Pressable

        onPress={() => handlePress(item)}

        style={[

          styles.card,

          { backgroundColor: colors.card, opacity: item.read ? 0.85 : 1 },

          shadows.sm,

          !item.read && { borderLeftWidth: 3, borderLeftColor: colors.primary },

        ]}

      >

        <View style={[styles.iconWrap, { backgroundColor: 'rgba(0,87,255,0.1)' }]}>

          <Icon size={20} color={colors.primary} />

        </View>

        <View style={styles.content}>

          <Text style={[Typography.titleMedium, { color: colors.text }]}>{item.title}</Text>

          <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginTop: 4 }]}>{item.message}</Text>

          <Text style={[Typography.labelMedium, { color: colors.textMuted, marginTop: 6 }]}>{item.timestamp}</Text>

        </View>

        <Pressable onPress={() => deleteNotification(item.id)} hitSlop={8} style={styles.deleteBtn}>
          <Trash2 size={16} color={colors.textMuted} />
        </Pressable>

      </Pressable>

    );

  };



  return (

    <ModuleScreen title="Notificaciones" subtitle="Alertas y novedades de tu ciudad" scrollable={false}>

      {notifications.some((n) => !n.read) && (

        <View style={{ paddingHorizontal: Spacing.xl, marginBottom: Spacing.md }}>

          <PrimaryButton label="Marcar todas como leídas" onPress={markAllRead} variant="outline" />

        </View>

      )}

      <FlatList

        data={notifications}

        keyExtractor={(item) => item.id}

        renderItem={renderItem}

        contentContainerStyle={{ paddingHorizontal: Spacing.xl, paddingBottom: 48 }}

        ListEmptyComponent={

          <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: 48 }]}>

            No tienes notificaciones

          </Text>

        }

      />

    </ModuleScreen>

  );

};



const styles = StyleSheet.create({

  card: {

    flexDirection: 'row',

    alignItems: 'flex-start',

    padding: Spacing.lg,

    borderRadius: BorderRadius.lg,

    marginBottom: Spacing.sm,

  },

  iconWrap: {

    width: 40,

    height: 40,

    borderRadius: BorderRadius.md,

    alignItems: 'center',

    justifyContent: 'center',

    marginRight: Spacing.md,

  },

  content: { flex: 1 },

  deleteBtn: { padding: Spacing.xs },

});

