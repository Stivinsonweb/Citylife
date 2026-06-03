import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { PostCard } from '@/components/cards/PostCard';
import { useAuthStore } from '@/store';
import { usePostsStore } from '@/store/postsStore';
import { useTheme } from '@/hooks';
import { Typography, Spacing } from '@/theme';

export const MisPublicacionesScreen: React.FC = () => {
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const myPosts = usePostsStore((s) => s.myPosts);
  const loadMyPosts = usePostsStore((s) => s.loadMyPosts);
  const toggleLike = usePostsStore((s) => s.toggleLike);
  const setReaction = usePostsStore((s) => s.setReaction);
  const votePoll = usePostsStore((s) => s.votePoll);
  const addComment = usePostsStore((s) => s.addComment);
  const reportPost = usePostsStore((s) => s.reportPost);
  const hidePost = usePostsStore((s) => s.hidePost);
  const deletePost = usePostsStore((s) => s.deletePost);

  useEffect(() => {
    if (user) loadMyPosts(user.id);
  }, [loadMyPosts, user]);

  if (!user) return null;

  return (
    <ModuleScreen title="Mis publicaciones" subtitle={`${myPosts.length} publicaciones en CityLife`}>
      {myPosts.length === 0 ? (
        <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.xl, paddingHorizontal: Spacing.xl }]}>
          Aún no has publicado nada. Ve a Inicio y comparte con tu comunidad.
        </Text>
      ) : (
        myPosts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            currentUserId={user.id}
            onReact={(emoji) => setReaction(post.id, user.id, emoji)}
            onReactToPost={(targetId, emoji) => setReaction(targetId, user.id, emoji)}
            onVotePoll={(optionId) => votePoll(post.id, optionId, user.id)}
            onComment={(text, parentId) =>
              addComment(
                post.id,
                { authorId: user.id, authorName: user.name, authorAvatar: user.avatar, text, timestamp: 'Ahora', parentId },
                user.id,
              )
            }
            onCommentToPost={(targetId, text, parentId) =>
              addComment(
                targetId,
                { authorId: user.id, authorName: user.name, authorAvatar: user.avatar, text, timestamp: 'Ahora', parentId },
                user.id,
              )
            }
            onReport={() => reportPost(post.id, user.id)}
            onHide={() => hidePost(post.id, user.id)}
            onDelete={() => deletePost(post.id, user.id)}
          />
        ))
      )}
      <View style={{ height: 48 }} />
    </ModuleScreen>
  );
};
