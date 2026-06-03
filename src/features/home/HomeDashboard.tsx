import React, { useEffect, useCallback } from 'react';

import { View, Text, StyleSheet } from 'react-native';

import { router, Href, useFocusEffect } from 'expo-router';

import { MODULE_ROUTES } from '@/constants/routes';

import { ScreenLayout } from '@/components/layouts/ScreenLayout';

import { SectionHeader } from '@/components/common/SectionHeader';

import { PostCard } from '@/components/cards/PostCard';

import { CreatePostBox } from '@/components/feed/CreatePostBox';

import { HomeFloatingActions } from '@/components/feed/HomeFloatingActions';

import { GuestBanner } from '@/components/common/GuestBanner';

import { HiddenPostSnackbar } from '@/components/feed/HiddenPostSnackbar';
import { HomeHeader } from '@/features/home/HomeHeader';

import { useAuthStore, useAppStore, useNotificationStore } from '@/store';

import { usePostsStore } from '@/store/postsStore';

import { useTheme, useRequireAuth } from '@/hooks';

import { Typography, Spacing } from '@/theme';

import { CreatePostPayload } from '@/types';

import { formatColombianPostTimestamp } from '@/utils/colombianTime';
import { notificationSuccess } from '@/utils/haptics';



const SCROLL_THRESHOLD = 320;



export const HomeDashboard: React.FC = () => {

  const { colors } = useTheme();

  const { isGuest, requireAuth } = useRequireAuth();

  const user = useAuthStore((s) => s.user);

  const setRefreshing = useAppStore((s) => s.setRefreshing);

  const isRefreshing = useAppStore((s) => s.isRefreshing);

  const posts = usePostsStore((s) => s.posts);

  const hydratePosts = usePostsStore((s) => s.hydrate);

  const createPost = usePostsStore((s) => s.createPost);

  const toggleLike = usePostsStore((s) => s.toggleLike);
  const setReaction = usePostsStore((s) => s.setReaction);

  const votePoll = usePostsStore((s) => s.votePoll);

  const addComment = usePostsStore((s) => s.addComment);

  const reportPost = usePostsStore((s) => s.reportPost);

  const hidePost = usePostsStore((s) => s.hidePost);
  const unhidePost = usePostsStore((s) => s.unhidePost);
  const repostPost = usePostsStore((s) => s.repostPost);

  const deletePost = usePostsStore((s) => s.deletePost);

  const loading = usePostsStore((s) => s.loading);
  const hydrateNotifications = useNotificationStore((s) => s.hydrate);



  const scrollRef = React.useRef<import('react-native').ScrollView>(null);

  const [showScrollTop, setShowScrollTop] = React.useState(false);

  const [publishModalOpen, setPublishModalOpen] = React.useState(false);
  const [hiddenUndo, setHiddenUndo] = React.useState<{ postId: string } | null>(null);



  useEffect(() => {

    if (user) hydratePosts(user.id);

  }, [hydratePosts, user]);



  useFocusEffect(
    useCallback(() => {
      hydrateNotifications();
    }, [hydrateNotifications]),
  );

  React.useEffect(() => {
    if (!hiddenUndo) return;
    const timer = setTimeout(() => setHiddenUndo(null), 8000);
    return () => clearTimeout(timer);
  }, [hiddenUndo]);



  const onRefresh = React.useCallback(async () => {

    if (!user) return;

    setRefreshing(true);

    await hydratePosts(user.id);

    setRefreshing(false);

  }, [hydratePosts, setRefreshing, user]);



  const handleScroll = (event: import('react-native').NativeSyntheticEvent<import('react-native').NativeScrollEvent>) => {

    setShowScrollTop(event.nativeEvent.contentOffset.y > SCROLL_THRESHOLD);

  };



  const scrollToTop = () => {

    scrollRef.current?.scrollTo({ y: 0, animated: true });

  };



  if (!user) return null;



  const openModule = (route: string) => {

    if (isGuest && route === MODULE_ROUTES.notificaciones) {

      requireAuth('ver notificaciones');

      return;

    }

    router.push(route as Href);

  };



  const openPublish = () => {

    if (!requireAuth('publicar')) return;

    setPublishModalOpen(true);

  };



  const handlePublish = async (payload: CreatePostPayload) => {

    if (!requireAuth('publicar')) return;

    await createPost(payload);

    notificationSuccess();

  };



  const handleHidePost = (postId: string) => {
    if (!requireAuth('ocultar publicaciones')) return;
    hidePost(postId, user.id);
    setHiddenUndo({ postId });
  };

  const handleUndoHide = () => {
    if (!hiddenUndo) return;
    unhidePost(hiddenUndo.postId, user.id);
    setHiddenUndo(null);
  };

  const guard = (action: string, fn: () => void) => {
    if (!requireAuth(action)) return;
    fn();
  };



  return (

    <View style={styles.wrapper}>

      <ScreenLayout

        scrollable

        scrollRef={scrollRef}

        onScroll={handleScroll}

        refreshing={isRefreshing}

        onRefresh={onRefresh}

      >

        <HomeHeader user={user} onNotifications={() => openModule(MODULE_ROUTES.notificaciones)} />

        {isGuest && <GuestBanner />}



        <CreatePostBox

          user={user}

          onPublish={handlePublish}

          modalVisible={publishModalOpen}

          onModalVisibleChange={setPublishModalOpen}

          onOpenRequest={() => requireAuth('publicar')}

        />



        <SectionHeader title="Publicaciones de ciudadanos" />



        {loading ? (

          <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.xl }]}>

            Cargando publicaciones...

          </Text>

        ) : posts.length === 0 ? (

          <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.xl }]}>

            Sé el primero en publicar algo en tu comunidad.

          </Text>

        ) : (

          posts.map((post) => (

            <PostCard

              key={post.id}

              post={post}

              currentUserId={user.id}

              onReact={(emoji) => void setReaction(post.id, user.id, emoji)}

              onReactToPost={(targetId, emoji) => void setReaction(targetId, user.id, emoji)}

              onVotePoll={(optionId) => guard('votar en encuestas', () => void votePoll(post.id, optionId, user.id))}

              onComment={(text, parentId) =>

                guard('comentar', () =>

                  void addComment(

                    post.id,

                    {

                      authorId: user.id,

                      authorName: user.name,

                      authorAvatar: user.avatar,

                      text,

                      timestamp: formatColombianPostTimestamp(),

                      parentId,

                    },

                    user.id,

                  ),

                )

              }

              onCommentToPost={(targetId, text, parentId) =>

                guard('comentar', () =>

                  void addComment(

                    targetId,

                    {

                      authorId: user.id,

                      authorName: user.name,

                      authorAvatar: user.avatar,

                      text,

                      timestamp: formatColombianPostTimestamp(),

                      parentId,

                    },

                    user.id,

                  ),

                )

              }

              onReport={() => void reportPost(post.id, user.id)}

              onHide={() => handleHidePost(post.id)}

              onRepost={() => repostPost(post.id, user)}

              onDelete={() => deletePost(post.id, user.id)}

            />

          ))

        )}



        <View style={styles.bottomSpacer} />

      </ScreenLayout>



      <HomeFloatingActions

        showScrollTop={showScrollTop}

        onPublish={openPublish}

        onScrollTop={scrollToTop}

      />

      <HiddenPostSnackbar
        visible={hiddenUndo !== null}
        onUndo={handleUndoHide}
        onDismiss={() => setHiddenUndo(null)}
      />

    </View>

  );

};



const styles = StyleSheet.create({

  wrapper: { flex: 1 },

  bottomSpacer: { height: 120 },

});

