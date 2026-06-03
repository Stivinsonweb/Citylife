import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  ChevronLeft,
  MoreVertical,
  UserPlus,
  UserCheck,
  UserMinus,
  Ban,
  Flag,
  UserRound,
} from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { PublicUserProfile } from '@/services/userProfileService';
import { ChatConversation, FriendshipStatus } from '@/types';
import { formatPresenceLabel } from '@/utils/presenceFormat';
import { UserPresence } from '@/types';
import { PostOptionsSheet, PostMenuOption } from '@/components/feed/PostOptionsSheet';
import { ProfilePhotoModal } from '@/components/chat/ProfilePhotoModal';
import { openUserProfile } from '@/utils/userNavigation';
import { getInitials } from '@/utils';

interface ChatHeaderProps {
  profile: PublicUserProfile;
  conversation: ChatConversation;
  presence: UserPresence | null;
  friendshipStatus: FriendshipStatus;
  onFriendAction: () => void;
  onBlock: () => void;
  onReport: () => void;
  onRemoveFriend: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  profile,
  conversation,
  presence,
  friendshipStatus,
  onFriendAction,
  onBlock,
  onReport,
  onRemoveFriend,
}) => {
  const { colors } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);

  const presenceLabel = formatPresenceLabel(presence);
  const isOnline = presence?.isOnline ?? false;
  const isCommerce = conversation.type === 'ciudadano-comerciante';

  const menuOptions = useMemo((): PostMenuOption[] => {
    const options: PostMenuOption[] = [
      {
        icon: UserRound,
        label: 'Ver perfil',
        onPress: () => openUserProfile(profile.id),
      },
    ];

    if (!isCommerce) {
      if (friendshipStatus === 'none') {
        options.push({ icon: UserPlus, label: 'Agregar amigo', onPress: onFriendAction });
      } else if (friendshipStatus === 'pending_out') {
        options.push({
          icon: UserPlus,
          label: 'Solicitud enviada',
          onPress: () => {},
          disabled: true,
        });
      } else if (friendshipStatus === 'pending_in') {
        options.push({ icon: UserCheck, label: 'Aceptar solicitud de amistad', onPress: onFriendAction });
      } else if (friendshipStatus === 'friends') {
        options.push({ icon: UserMinus, label: 'Eliminar de amigos', onPress: onRemoveFriend, destructive: true });
      }
    }

    options.push(
      { icon: Ban, label: 'Bloquear usuario', onPress: onBlock, destructive: true },
      { icon: Flag, label: 'Reportar usuario', onPress: onReport, destructive: true },
    );

    return options;
  }, [friendshipStatus, isCommerce, onBlock, onFriendAction, onRemoveFriend, onReport, profile.id]);

  const subtitle = isCommerce
    ? `Comercio · ${presenceLabel}`
    : friendshipStatus === 'friends'
      ? `Amigos · ${presenceLabel}`
      : presenceLabel;

  return (
    <>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surface }]}>
          <ChevronLeft size={22} color={colors.text} />
        </Pressable>

        <Pressable onPress={() => setPhotoOpen(true)} style={styles.avatarWrap}>
          {profile.avatar ? (
            <Image source={{ uri: profile.avatar }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, styles.initials, { backgroundColor: colors.primary }]}>
              <Text style={[Typography.labelLarge, { color: '#FFF' }]}>{getInitials(profile.name)}</Text>
            </View>
          )}
          <View
            style={[
              styles.presenceDot,
              { backgroundColor: isOnline ? '#00C853' : colors.textMuted, borderColor: colors.card },
            ]}
          />
        </Pressable>

        <Pressable onPress={() => openUserProfile(profile.id)} style={styles.titleBlock}>
          <Text style={[Typography.titleMedium, { color: colors.text }]} numberOfLines={1}>
            {profile.name}
          </Text>
          <Text
            style={[
              Typography.labelMedium,
              { color: isOnline ? '#00C853' : colors.textMuted, marginTop: 2 },
            ]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setMenuOpen(true)}
          style={[styles.menuBtn, { backgroundColor: colors.surface }]}
          accessibilityLabel="Opciones del chat"
        >
          <MoreVertical size={20} color={colors.text} />
        </Pressable>
      </View>

      <ProfilePhotoModal
        visible={photoOpen}
        onClose={() => setPhotoOpen(false)}
        name={profile.name}
        avatarUri={profile.avatar}
      />

      <PostOptionsSheet visible={menuOpen} onClose={() => setMenuOpen(false)} options={menuOptions} />
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  initials: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  presenceDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
