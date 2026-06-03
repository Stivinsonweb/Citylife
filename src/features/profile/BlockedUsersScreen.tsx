import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { UserX } from 'lucide-react-native';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { useAuthStore } from '@/store';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { blockService } from '@/services/blockService';
import { userProfileService, PublicUserProfile } from '@/services/userProfileService';
import { getInitials } from '@/utils';
import { notificationSuccess } from '@/utils/haptics';

export const BlockedUsersScreen: React.FC = () => {
  const { colors, shadows } = useTheme();
  const user = useAuthStore((s) => s.user);
  const [blocked, setBlocked] = useState<PublicUserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBlocked = async () => {
    if (!user) {
      setBlocked([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ids = await blockService.getBlockedIds(user.id);
    const profiles = (
      await Promise.all(ids.map((id) => userProfileService.getProfile(id)))
    ).filter((p): p is PublicUserProfile => Boolean(p));
    setBlocked(profiles);
    setLoading(false);
  };

  useEffect(() => {
    void loadBlocked();
  }, [user?.id]);

  const handleUnblock = async (blockedId: string) => {
    if (!user) return;
    await blockService.unblockUser(user.id, blockedId);
    notificationSuccess();
    await loadBlocked();
  };

  if (!user) return null;

  return (
    <ModuleScreen title="Usuarios bloqueados" subtitle="Gestiona quién no puede contactarte">
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: Spacing.xl }} />
      ) : blocked.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }, shadows.sm]}>
          <UserX size={32} color={colors.textMuted} />
          <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.md }]}>
            No tienes usuarios bloqueados.
          </Text>
        </View>
      ) : (
        blocked.map((profile) => (
          <View
            key={profile.id}
            style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }, shadows.sm]}
          >
            {profile.avatar ? (
              <Image source={{ uri: profile.avatar }} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={[styles.avatar, styles.initials, { backgroundColor: colors.primary }]}>
                <Text style={[Typography.labelLarge, { color: '#FFF' }]}>{getInitials(profile.name)}</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={[Typography.titleMedium, { color: colors.text }]}>{profile.name}</Text>
              <Text style={[Typography.bodySmall, { color: colors.textMuted }]}>{profile.city}</Text>
            </View>
            <PrimaryButton
              label="Desbloquear"
              onPress={() => void handleUnblock(profile.id)}
              variant="outline"
              style={{ minWidth: 110, paddingVertical: Spacing.sm }}
            />
          </View>
        ))
      )}
      <View style={{ height: 48 }} />
    </ModuleScreen>
  );
};

const styles = StyleSheet.create({
  empty: {
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    alignItems: 'center',
    maxWidth: 560,
    alignSelf: 'center',
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
    maxWidth: 560,
    alignSelf: 'center',
    width: '100%',
  },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  initials: { alignItems: 'center', justifyContent: 'center' },
});
