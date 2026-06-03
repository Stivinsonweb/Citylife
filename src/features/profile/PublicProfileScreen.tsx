import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Pressable, Alert } from 'react-native';
import { Image } from 'expo-image';
import { MessageCircle, UserPlus, UserCheck, UserMinus } from 'lucide-react-native';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { PostCard } from '@/components/cards/PostCard';
import { useTheme } from '@/hooks';
import { useAuthStore } from '@/store';
import { usePostsStore } from '@/store/postsStore';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { userProfileService, PublicUserProfile } from '@/services/userProfileService';
import { friendsService } from '@/services/friendsService';
import { getInitials } from '@/utils';
import { openChatWithUser, openChatWithMerchant } from '@/utils/chatNavigation';
import { formatPresenceLabel } from '@/utils/presenceFormat';
import { presenceService } from '@/services/presenceService';
import { CitizenPost, FriendshipStatus } from '@/types';

interface PublicProfileScreenProps {
  userId: string;
}

export const PublicProfileScreen: React.FC<PublicProfileScreenProps> = ({ userId }) => {
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const setReaction = usePostsStore((s) => s.setReaction);
  const votePoll = usePostsStore((s) => s.votePoll);
  const addComment = usePostsStore((s) => s.addComment);
  const reportPost = usePostsStore((s) => s.reportPost);
  const hidePost = usePostsStore((s) => s.hidePost);
  const repostPost = usePostsStore((s) => s.repostPost);
  const deletePost = usePostsStore((s) => s.deletePost);
  const hydratePosts = usePostsStore((s) => s.hydrate);

  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [posts, setPosts] = useState<CitizenPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [friendshipStatus, setFriendshipStatus] = useState<FriendshipStatus>('none');
  const [presenceLabel, setPresenceLabel] = useState('');

  const isSelf = user?.id === userId;

  const reloadProfile = useCallback(async () => {
    const [p, userPosts, friendship, presence] = await Promise.all([
      userProfileService.getProfile(userId),
      userProfileService.getUserPosts(userId),
      user ? friendsService.getFriendshipStatus(user.id, userId) : Promise.resolve('none' as FriendshipStatus),
      presenceService.getPresence(userId),
    ]);
    setProfile(p);
    setPosts(userPosts);
    setFriendshipStatus(friendship);
    setPresenceLabel(formatPresenceLabel(presence));
  }, [user, userId]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await reloadProfile();
      setLoading(false);
    };
    load();
  }, [reloadProfile]);

  const refreshPosts = async () => {
    if (user) await hydratePosts(user.id);
    const userPosts = await userProfileService.getUserPosts(userId);
    setPosts(userPosts);
  };

  if (loading) {
    return (
      <ModuleScreen title="Perfil" scrollable={false}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: Spacing['3xl'] }} />
      </ModuleScreen>
    );
  }

  if (!profile) {
    return (
      <ModuleScreen title="Perfil" subtitle="Usuario no encontrado">
        <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.xl }]}>
          No encontramos este perfil en CityLife.
        </Text>
      </ModuleScreen>
    );
  }

  if (!user) return null;

  const handleMessage = async () => {
    if (!profile) return;
    try {
      if (profile.userType === 'comerciante') {
        await openChatWithMerchant(user, profile);
      } else {
        await openChatWithUser(user, profile, 'ciudadano-ciudadano');
      }
    } catch (e) {
      Alert.alert('Chat', e instanceof Error ? e.message : 'No se pudo abrir el chat.');
    }
  };

  const handleFriendAction = async () => {
    if (!profile) return;
    if (friendshipStatus === 'pending_in') {
      await friendsService.acceptFriendRequest(user.id, profile.id);
      Alert.alert('Amigos', 'Solicitud aceptada.');
    } else if (friendshipStatus === 'none') {
      await friendsService.sendFriendRequest(user.id, profile.id);
      Alert.alert('Amigos', 'Solicitud enviada.');
    } else if (friendshipStatus === 'friends') {
      Alert.alert('Eliminar amigo', `¿Quitar a ${profile.name} de tus amigos?`, [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await friendsService.removeFriend(user.id, profile.id);
            await reloadProfile();
          },
        },
      ]);
      return;
    }
    await reloadProfile();
  };

  const friendButtonLabel =
    friendshipStatus === 'friends'
      ? 'Amigos'
      : friendshipStatus === 'pending_out'
        ? 'Solicitud enviada'
        : friendshipStatus === 'pending_in'
          ? 'Aceptar solicitud'
          : 'Agregar amigo';

  return (
    <ModuleScreen title={profile.name} subtitle={`${profile.city} · ${presenceLabel}`}>
      <View style={[styles.headerCard, { backgroundColor: colors.card }]}>
        {profile.avatar ? (
          <Image source={{ uri: profile.avatar }} style={styles.avatar} contentFit="cover" />
        ) : (
          <View style={[styles.avatar, styles.initials, { backgroundColor: colors.primary }]}>
            <Text style={[Typography.headlineMedium, { color: '#FFF' }]}>{getInitials(profile.name)}</Text>
          </View>
        )}
        <Text style={[Typography.titleLarge, { color: colors.text, marginTop: Spacing.md }]}>{profile.name}</Text>
        <Text style={[Typography.bodyMedium, { color: colors.textSecondary, marginTop: 4 }]}>{profile.city}</Text>
        <Text style={[Typography.labelMedium, { color: colors.primary, marginTop: 4 }]}>{presenceLabel}</Text>
        {profile.memberSince ? (
          <Text style={[Typography.labelMedium, { color: colors.textMuted, marginTop: 4 }]}>
            Miembro desde {profile.memberSince}
          </Text>
        ) : null}
        {profile.bio ? (
          <Text style={[Typography.bodyMedium, { color: colors.text, marginTop: Spacing.md, textAlign: 'center' }]}>
            {profile.bio}
          </Text>
        ) : null}
        <Text style={[Typography.labelLarge, { color: colors.primary, marginTop: Spacing.md }]}>
          {posts.length} publicación{posts.length === 1 ? '' : 'es'}
        </Text>

        {!isSelf ? (
          <View style={styles.actionsRow}>
            <Pressable onPress={handleMessage} style={[styles.actionBtn, { backgroundColor: colors.primary }]}>
              <MessageCircle size={16} color="#FFF" />
              <Text style={[Typography.labelLarge, { color: '#FFF', marginLeft: 6 }]}>Enviar mensaje</Text>
            </Pressable>
            {profile.userType !== 'comerciante' ? (
              <Pressable
                onPress={handleFriendAction}
                disabled={friendshipStatus === 'pending_out'}
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderWidth: 1,
                    opacity: friendshipStatus === 'pending_out' ? 0.7 : 1,
                  },
                ]}
              >
                {friendshipStatus === 'friends' ? (
                  <UserMinus size={16} color={colors.text} />
                ) : friendshipStatus === 'pending_in' ? (
                  <UserCheck size={16} color={colors.primary} />
                ) : (
                  <UserPlus size={16} color={colors.primary} />
                )}
                <Text style={[Typography.labelLarge, { color: colors.text, marginLeft: 6 }]}>{friendButtonLabel}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>

      {posts.length === 0 ? (
        <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.xl }]}>
          Esta persona aún no tiene publicaciones visibles.
        </Text>
      ) : (
        posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            currentUserId={user.id}
            onReact={(emoji) => {
              setReaction(post.id, user.id, emoji).then(refreshPosts);
            }}
            onReactToPost={(targetId, emoji) => {
              setReaction(targetId, user.id, emoji).then(refreshPosts);
            }}
            onVotePoll={(optionId) => votePoll(post.id, optionId, user.id).then(refreshPosts)}
            onComment={(text, parentId) =>
              addComment(
                post.id,
                {
                  authorId: user.id,
                  authorName: user.name,
                  authorAvatar: user.avatar,
                  text,
                  timestamp: 'Ahora',
                  parentId,
                },
                user.id,
              ).then(refreshPosts)
            }
            onCommentToPost={(targetId, text, parentId) =>
              addComment(
                targetId,
                {
                  authorId: user.id,
                  authorName: user.name,
                  authorAvatar: user.avatar,
                  text,
                  timestamp: 'Ahora',
                  parentId,
                },
                user.id,
              ).then(refreshPosts)
            }
            onReport={() => reportPost(post.id, user.id).then(refreshPosts)}
            onHide={() => hidePost(post.id, user.id).then(refreshPosts)}
            onRepost={() => repostPost(post.id, user).then((created) => {
              refreshPosts();
              return created;
            })}
            onDelete={() => deletePost(post.id, user.id).then(refreshPosts)}
          />
        ))
      )}
      <View style={{ height: 48 }} />
    </ModuleScreen>
  );
};

const styles = StyleSheet.create({
  headerCard: {
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    padding: Spacing.xl,
    borderRadius: BorderRadius.xl,
  },
  avatar: { width: 88, height: 88, borderRadius: 44 },
  initials: { alignItems: 'center', justifyContent: 'center' },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    justifyContent: 'center',
    marginTop: Spacing.lg,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
});
