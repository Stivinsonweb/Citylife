import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Modal, FlatList, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { CitizenPost } from '@/types';
import { useAuthStore } from '@/store';
import { friendsService } from '@/services/friendsService';
import { userProfileService, PublicUserProfile } from '@/services/userProfileService';
import { postShareService } from '@/services/postShareService';
import { getInitials } from '@/utils';
import { notificationSuccess } from '@/utils/haptics';
import { showAlert } from '@/utils/feedback';

interface ShareToFriendsSheetProps {
  visible: boolean;
  onClose: () => void;
  post: CitizenPost;
}

export const ShareToFriendsSheet: React.FC<ShareToFriendsSheetProps> = ({ visible, onClose, post }) => {
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const [friends, setFriends] = useState<PublicUserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const loadFriends = useCallback(async () => {
    if (!user) {
      setFriends([]);
      return;
    }
    setLoading(true);
    const ids = await friendsService.getFriendIds(user.id);
    const profiles = (
      await Promise.all(ids.map((id) => userProfileService.getProfile(id)))
    ).filter((p): p is PublicUserProfile => Boolean(p));
    setFriends(profiles);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (visible) void loadFriends();
  }, [visible, loadFriends]);

  const handleShare = async (friend: PublicUserProfile) => {
    if (!user || sendingId) return;
    setSendingId(friend.id);
    const result = await postShareService.sharePostToFriend(user, friend.id, post);
    setSendingId(null);
    if (!result.ok) {
      showAlert('Compartir', result.error ?? 'No se pudo enviar.');
      return;
    }
    notificationSuccess();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.card }]}>
          <View style={styles.header}>
            <Text style={[Typography.titleMedium, { color: colors.text }]}>Enviar a amigos</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <X size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: Spacing.xl }} />
          ) : friends.length === 0 ? (
            <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginVertical: Spacing.xl }]}>
              Aún no tienes amigos para compartir. Agrega amigos desde sus perfiles.
            </Text>
          ) : (
            <FlatList
              data={friends}
              keyExtractor={(item) => item.id}
              style={{ maxHeight: 360 }}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => void handleShare(item)}
                  disabled={sendingId === item.id}
                  style={[styles.friendRow, { borderBottomColor: colors.border }]}
                >
                  {item.avatar ? (
                    <Image source={{ uri: item.avatar }} style={styles.avatar} contentFit="cover" />
                  ) : (
                    <View style={[styles.avatar, styles.initials, { backgroundColor: colors.primary }]}>
                      <Text style={[Typography.labelLarge, { color: '#FFF' }]}>{getInitials(item.name)}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={[Typography.bodyLarge, { color: colors.text }]}>{item.name}</Text>
                    <Text style={[Typography.bodySmall, { color: colors.textMuted }]}>{item.city}</Text>
                  </View>
                  {sendingId === item.id ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Text style={[Typography.labelLarge, { color: colors.primary }]}>Enviar</Text>
                  )}
                </Pressable>
              )}
            />
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing['3xl'],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing.md,
  },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  initials: { alignItems: 'center', justifyContent: 'center' },
});
