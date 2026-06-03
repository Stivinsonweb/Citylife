import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList } from 'react-native';
import { router, Href, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import { MessageCircle } from 'lucide-react-native';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { ScreenLayout } from '@/components/layouts/ScreenLayout';
import { useTheme, useRequireAuth } from '@/hooks';
import { GuestBanner } from '@/components/common/GuestBanner';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { ChatConversation, ChatType } from '@/types';
import { chatService } from '@/services/chatService';
import { presenceService } from '@/services/presenceService';
import { formatPresenceLabel } from '@/utils/presenceFormat';
import { useAuthStore } from '@/store';
import { getInitials } from '@/utils';
import { openUserProfile } from '@/utils/userNavigation';

const FILTERS: { key: ChatType | 'all'; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'ciudadano-ciudadano', label: 'Ciudadanos' },
  { key: 'ciudadano-comerciante', label: 'Comercios' },
];

interface ChatScreenProps {
  variant?: 'tab' | 'module';
}

export const ChatScreen: React.FC<ChatScreenProps> = ({ variant = 'module' }) => {
  const { colors, shadows } = useTheme();
  const { isGuest, requireAuth } = useRequireAuth();
  const user = useAuthStore((s) => s.user);
  const [filter, setFilter] = useState<ChatType | 'all'>('all');
  const [conversations, setConversations] = useState<ChatConversation[]>([]);

  const load = useCallback(async () => {
    if (!user) return;
    const list = await chatService.getConversations(user.id);
    setConversations(list);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      void presenceService.touchLastSeen(user.id);
      load();
    }, [load, user]),
  );

  const filtered = filter === 'all' ? conversations : conversations.filter((c) => c.type === filter);

  const content = (
    <>
      {variant === 'tab' && (
        <View style={styles.tabHeader}>
          <Text style={[Typography.displayMedium, { color: colors.text }]}>Chat</Text>
          <Text style={[Typography.bodyMedium, { color: colors.textSecondary, marginTop: 4 }]}>
            Amigos y comercios · mensajes independientes
          </Text>
        </View>
      )}

      {variant === 'tab' && isGuest && <GuestBanner compact />}

      <View style={styles.filters}>
        {FILTERS.map(({ key, label }) => (
          <Pressable
            key={key}
            onPress={() => setFilter(key)}
            style={[styles.chip, { backgroundColor: filter === key ? colors.primary : colors.card }]}
          >
            <Text style={[Typography.labelMedium, { color: filter === key ? '#FFF' : colors.text }]}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        scrollEnabled={variant === 'tab'}
        contentContainerStyle={{ paddingHorizontal: Spacing.xl, paddingBottom: 100 }}
        renderItem={({ item }) => (
          <ChatRow
            item={item}
            colors={colors}
            shadows={shadows}
            onPress={() => {
              if (!requireAuth('usar el chat')) return;
              router.push(`/(modules)/chat/${item.id}` as Href);
            }}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <MessageCircle size={40} color={colors.textMuted} />
            <Text style={[Typography.bodyMedium, { color: colors.textMuted, marginTop: Spacing.md }]}>
              No hay conversaciones
            </Text>
          </View>
        }
      />
    </>
  );

  if (variant === 'tab') {
    return <ScreenLayout edges={['top']}>{content}</ScreenLayout>;
  }

  return (
    <ModuleScreen title="Chat CityLife" subtitle="Mensajes entre amigos y comercios">
      {content}
    </ModuleScreen>
  );
};

function ChatRow({
  item,
  colors,
  shadows,
  onPress,
}: {
  item: ChatConversation;
  colors: ReturnType<typeof useTheme>['colors'];
  shadows: ReturnType<typeof useTheme>['shadows'];
  onPress: () => void;
}) {
  const participant = item.participants[0];
  const [presenceLabel, setPresenceLabel] = useState('');

  useEffect(() => {
    presenceService.getPresence(item.peerUserId).then((p) => setPresenceLabel(formatPresenceLabel(p)));
  }, [item.peerUserId]);

  return (
    <Pressable onPress={onPress} style={[styles.row, { backgroundColor: colors.card }, shadows.sm]}>
      <Pressable
        onPress={(e) => {
          e.stopPropagation?.();
          openUserProfile(item.peerUserId);
        }}
        style={styles.avatarWrap}
        accessibilityLabel={`Ver perfil de ${participant.name}`}
      >
        {participant.avatar ? (
          <Image source={{ uri: participant.avatar }} style={styles.avatarImage} contentFit="cover" />
        ) : (
          <View style={[styles.avatar, styles.initials, { backgroundColor: colors.primary }]}>
            <Text style={[Typography.labelLarge, { color: '#FFF' }]}>{getInitials(participant.name)}</Text>
          </View>
        )}
      </Pressable>
      <View style={styles.content}>
        <View style={styles.rowHeader}>
          <Text style={[Typography.titleMedium, { color: colors.text }]}>{participant.name}</Text>
          <Text style={[Typography.labelMedium, { color: colors.textMuted }]}>{item.lastTimestamp}</Text>
        </View>
        <Text style={[Typography.bodySmall, { color: colors.textSecondary }]} numberOfLines={1}>
          {item.lastMessage || 'Sin mensajes aún'}
        </Text>
        <Text style={[Typography.labelMedium, { color: colors.textMuted, marginTop: 4 }]} numberOfLines={1}>
          {presenceLabel}
        </Text>
        <Text style={[Typography.labelMedium, { color: colors.primary, marginTop: 2 }]}>
          {item.type === 'ciudadano-comerciante' ? 'Comercio' : 'Ciudadano'}
          {item.messageRequestStatus === 'pending' ? ' · Solicitud pendiente' : ''}
        </Text>
      </View>
      {item.unread > 0 && (
        <View style={styles.badge}>
          <Text style={[Typography.labelMedium, { color: '#FFF' }]}>{item.unread}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabHeader: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, marginBottom: Spacing.lg },
  filters: { flexDirection: 'row', paddingHorizontal: Spacing.xl, gap: Spacing.sm, marginBottom: Spacing.lg },
  chip: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: BorderRadius.full },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
  },
  avatarWrap: { marginRight: Spacing.md },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  initials: { alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: 48, height: 48, borderRadius: 24 },
  content: { flex: 1 },
  rowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: {
    backgroundColor: '#FF3D00',
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  empty: { alignItems: 'center', paddingVertical: 48 },
});
