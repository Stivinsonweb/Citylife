import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Image } from 'expo-image';
import {
  X,
  MessageCircle,
  Flag,
  Share2,
  EyeOff,
  Trash2,
  MoreHorizontal,
  Copy,
} from 'lucide-react-native';
import { useTheme, useRequireAuth, useResponsiveLayout } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { CitizenPost } from '@/types';
import { summarizeReactions } from '@/constants/reactions';
import { getInitials } from '@/utils';
import { notificationSuccess } from '@/utils/haptics';
import { ReactionPicker } from '@/components/feed/ReactionPicker';
import { CommentThread } from '@/components/feed/CommentThread';
import { PostShareSheet } from '@/components/feed/PostShareSheet';
import { ShareToFriendsSheet } from '@/components/feed/ShareToFriendsSheet';
import { RepostEmbed } from '@/components/feed/RepostEmbed';
import { PostOptionsSheet, PostMenuOption } from '@/components/feed/PostOptionsSheet';
import { copyPostText, sharePost } from '@/utils/postActions';
import { openUserProfile } from '@/utils/userNavigation';
import { confirmAction } from '@/utils/feedback';
import { formatPostDisplayTimestamp } from '@/utils/colombianTime';
import { getReactionCount, getCommentCount } from '@/utils/postEngagement';
import { usePostsStore } from '@/store/postsStore';
import { useAuthStore } from '@/store';
import { isGuestUser } from '@/utils/roles';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface PostDetailModalProps {
  post: CitizenPost | null;
  visible: boolean;
  currentUserId: string;
  onClose: () => void;
  onReact: (emoji: string) => void;
  onReactToPost?: (postId: string, emoji: string) => void;
  onVotePoll?: (optionId: string) => void;
  onComment?: (text: string, parentId?: string) => void;
  onCommentToPost?: (postId: string, text: string, parentId?: string) => void;
  onReport: () => void;
  onHide?: () => void;
  onRepost?: () => void | Promise<boolean>;
  onDelete?: () => void;
}

export const PostDetailModal: React.FC<PostDetailModalProps> = ({
  post,
  visible,
  currentUserId,
  onClose,
  onReact,
  onReactToPost,
  onVotePoll,
  onComment,
  onCommentToPost,
  onReport,
  onHide,
  onRepost,
  onDelete,
}) => {
  const { colors } = useTheme();
  const { requireAuth } = useRequireAuth();
  const { width, horizontalPadding } = useResponsiveLayout();
  const [showComments, setShowComments] = useState(false);
  const [showOriginalComments, setShowOriginalComments] = useState(false);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [reactionPickerVisible, setReactionPickerVisible] = useState(false);
  const [reactionTarget, setReactionTarget] = useState<'wrapper' | 'original'>('wrapper');

  const [shareVisible, setShareVisible] = useState(false);
  const [friendsShareVisible, setFriendsShareVisible] = useState(false);
  const authUser = useAuthStore((s) => s.user);
  const canShareToFriends = Boolean(authUser && !isGuestUser(authUser));

  React.useEffect(() => {
    if (!visible) {
      setShowComments(false);
      setShowOriginalComments(false);
      setOptionsVisible(false);
      setReactionPickerVisible(false);
      setShareVisible(false);
      setReactionTarget('wrapper');
    }
  }, [visible]);

  if (!post) return null;

  const livePost = usePostsStore((s) => s.posts.find((p) => p.id === post.id) ?? post);
  const originalPost = usePostsStore((s) =>
    livePost.repostOf ? s.posts.find((p) => p.id === livePost.repostOf!.postId) : undefined,
  );

  const liked = livePost.likes.includes(currentUserId);
  const userReaction = livePost.reactions?.[currentUserId];
  const reactionSummary = summarizeReactions(livePost.reactions);
  const reactionCount = getReactionCount(livePost);
  const commentCount = getCommentCount(livePost);
  const originalUserReaction = originalPost?.reactions?.[currentUserId];
  const originalReactionCount = originalPost ? getReactionCount(originalPost) : 0;
  const originalCommentCount = originalPost ? getCommentCount(originalPost) : 0;
  const isRepost = Boolean(livePost.repostOf);
  const postTimeLabel = formatPostDisplayTimestamp(livePost);
  const isOwner = livePost.authorId === currentUserId;
  const alreadyReported = livePost.reportedBy?.includes(currentUserId);
  const postText =
    livePost.repostOf?.content ??
    (livePost.type === 'poll' && livePost.poll ? livePost.poll.question : livePost.content);
  const shareAuthorName = livePost.repostOf?.authorName ?? livePost.authorName;
  const canRepost = Boolean(onRepost) && livePost.authorId !== currentUserId;

  const openShareSheet = () => {
    if (!requireAuth('compartir publicaciones')) return;
    setShareVisible(true);
  };

  const handleRepost = async () => {
    if (!onRepost) return;
    const created = await Promise.resolve(onRepost());
    if (created !== false) notificationSuccess();
  };

  const applyReaction = (target: 'wrapper' | 'original', emoji: string) => {
    if (target === 'original' && livePost.repostOf && onReactToPost) {
      onReactToPost(livePost.repostOf.postId, emoji);
    } else {
      onReact(emoji);
    }
  };

  const removeReaction = (target: 'wrapper' | 'original') => {
    const emoji = target === 'original' ? originalUserReaction : userReaction;
    if (!emoji) return;
    applyReaction(target, emoji);
    notificationSuccess();
  };

  const handleShare = () => openShareSheet();

  const handleCopy = async () => {
    if (!requireAuth('copiar publicaciones')) return;
    await copyPostText(postText);
    notificationSuccess();
  };

  const handleHide = () => {
    if (!requireAuth('ocultar publicaciones')) return;
    onHide?.();
    onClose();
  };

  const handleDelete = () => {
    if (!requireAuth('eliminar publicaciones')) return;
    confirmAction(
      'Eliminar publicación',
      'Esta acción no se puede deshacer.',
      'Eliminar',
      () => {
        onDelete?.();
        notificationSuccess();
        onClose();
      },
      true,
    );
  };

  const handleReport = () => {
    if (!requireAuth('reportar publicaciones')) return;
    if (alreadyReported) return;
    confirmAction(
      'Reportar publicación',
      '¿Deseas reportar este contenido?',
      'Reportar',
      () => {
        onReport();
        notificationSuccess();
      },
      true,
    );
  };

  const requireCommentAuth = () => requireAuth('comentar');

  const submitComment = (text: string, parentId?: string) => {
    if (!requireCommentAuth()) return;
    onComment?.(text, parentId);
    setShowComments(true);
    notificationSuccess();
  };

  const submitOriginalComment = (text: string, parentId?: string) => {
    if (!requireCommentAuth()) return;
    if (livePost.repostOf && onCommentToPost) {
      onCommentToPost(livePost.repostOf.postId, text, parentId);
      setShowOriginalComments(true);
      notificationSuccess();
    }
  };

  const openReactionPicker = (target: 'wrapper' | 'original') => {
    if (!requireAuth('reaccionar')) return;
    setReactionTarget(target);
    setReactionPickerVisible(true);
  };

  const sheetWidth = Math.min(width - horizontalPadding * 2, 560);

  const optionItems: PostMenuOption[] = [
    { icon: Copy, label: 'Copiar texto', onPress: handleCopy },
    { icon: Share2, label: 'Compartir', onPress: handleShare },
    { icon: EyeOff, label: 'Ocultar publicación', onPress: handleHide },
    {
      icon: Flag,
      label: alreadyReported ? 'Ya reportada' : 'Reportar',
      onPress: handleReport,
      disabled: alreadyReported,
    },
    ...(isOwner && onDelete
      ? [{ icon: Trash2, label: 'Eliminar', onPress: handleDelete, destructive: true }]
      : []),
  ];

  return (
    <>
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.background,
              maxHeight: SCREEN_HEIGHT * 0.92,
              width: sheetWidth,
              alignSelf: 'center',
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[Typography.titleLarge, { color: colors.text }]}>Publicación</Text>
            <View style={styles.headerActions}>
              <Pressable onPress={() => setOptionsVisible(true)} hitSlop={12} style={styles.headerIconBtn}>
                <MoreHorizontal size={22} color={colors.text} />
              </Pressable>
              <Pressable onPress={onClose} hitSlop={12}>
                <X size={24} color={colors.text} />
              </Pressable>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <Pressable onPress={() => openUserProfile(post.authorId)} style={styles.authorRow}>
              {post.authorAvatar ? (
                <Image source={{ uri: post.authorAvatar }} style={styles.avatar} contentFit="cover" />
              ) : (
                <View style={[styles.avatar, styles.initials, { backgroundColor: colors.primary }]}>
                  <Text style={[Typography.labelLarge, { color: '#FFF' }]}>{getInitials(post.authorName)}</Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={[Typography.titleMedium, { color: colors.text }]}>{post.authorName}</Text>
                <Text style={[Typography.bodySmall, { color: colors.textMuted }]}>
                  {post.repostOf ? 'Republicó · ' : ''}
                  {post.authorCity} · {postTimeLabel}
                </Text>
              </View>
            </Pressable>

            {livePost.repostOf ? (
              <>
                {livePost.content.trim().length > 0 ? (
                  <Text style={[Typography.bodyLarge, { color: colors.text, marginTop: Spacing.lg, lineHeight: 24 }]}>
                    {livePost.content}
                  </Text>
                ) : null}
                <RepostEmbed
                  repost={livePost.repostOf}
                  originalReactionCount={originalReactionCount}
                  originalUserReaction={originalUserReaction}
                  originalReactions={originalPost?.reactions}
                  onReactOriginal={() => openReactionPicker('original')}
                />
                {onCommentToPost && (showOriginalComments || originalCommentCount > 0) ? (
                  <View style={[styles.commentsSection, { borderTopColor: colors.border }]}>
                    <Text style={[Typography.titleMedium, { color: colors.text, marginBottom: Spacing.md }]}>
                      Comentarios del original ({originalCommentCount})
                    </Text>
                    <CommentThread
                      comments={originalPost?.comments ?? []}
                      onSubmit={submitOriginalComment}
                      onRequireAuth={requireCommentAuth}
                    />
                  </View>
                ) : onCommentToPost && originalCommentCount === 0 ? (
                  <Pressable onPress={() => setShowOriginalComments(true)} style={{ marginTop: Spacing.md }}>
                    <Text style={[Typography.labelLarge, { color: colors.primary }]}>Comentar en el original</Text>
                  </Pressable>
                ) : null}
              </>
            ) : (
              <>
                <Text style={[Typography.bodyLarge, { color: colors.text, marginTop: Spacing.lg, lineHeight: 24 }]}>
                  {post.type === 'poll' && post.poll ? post.poll.question : post.content}
                </Text>

                {post.type !== 'poll' && post.image ? (
                  <Image source={{ uri: post.image }} style={styles.fullImage} contentFit="cover" />
                ) : null}

                {post.type === 'poll' && post.poll ? (
                  <View style={styles.pollBox}>
                    {post.poll.options.map((option) => {
                      const totalVotes = post.poll!.options.reduce((sum, o) => sum + o.votes.length, 0);
                      const pct = totalVotes > 0 ? Math.round((option.votes.length / totalVotes) * 100) : 0;
                      const voted = option.votes.includes(currentUserId);
                      return (
                        <Pressable
                          key={option.id}
                          onPress={() => {
                            if (!requireAuth('votar en encuestas')) return;
                            onVotePoll?.(option.id);
                          }}
                          style={[
                            styles.pollOption,
                            { borderColor: voted ? colors.primary : colors.border, backgroundColor: colors.surface },
                          ]}
                        >
                          <View style={[styles.pollFill, { width: `${pct}%`, backgroundColor: 'rgba(0,87,255,0.15)' }]} />
                          <Text style={[Typography.bodyMedium, { color: colors.text, flex: 1 }]}>{option.text}</Text>
                          <Text style={[Typography.labelMedium, { color: colors.textMuted }]}>{pct}%</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </>
            )}

            {(reactionCount > 0 || userReaction) ? (
              <Text style={[Typography.bodySmall, { color: colors.textMuted, marginTop: Spacing.sm }]}>
                {reactionSummary || userReaction || '👍'} · {reactionCount}{' '}
                {reactionCount === 1 ? 'reacción' : 'reacciones'}
                {isRepost ? ` · ${livePost.authorName}` : ''}
              </Text>
            ) : null}

            {(showComments || commentCount > 0) && onComment ? (
              <View style={[styles.commentsSection, { borderTopColor: colors.border }]}>
                <Text style={[Typography.titleMedium, { color: colors.text, marginBottom: Spacing.md }]}>
                  Comentarios ({commentCount})
                </Text>
                <CommentThread
                  comments={livePost.comments}
                  onSubmit={submitComment}
                  onRequireAuth={requireCommentAuth}
                />
              </View>
            ) : null}
          </ScrollView>

          <View style={[styles.actions, { borderTopColor: colors.border, backgroundColor: colors.card }]}>
            <Pressable onPress={() => openReactionPicker('wrapper')} style={styles.actionBtn}>
              <Text style={styles.actionEmoji}>{userReaction ?? '👍'}</Text>
              <Text style={[Typography.labelMedium, { color: liked ? colors.primary : colors.textSecondary, marginTop: 2 }]}>
                {isRepost ? 'Me gusta' : 'Reaccionar'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                if (!requireAuth('comentar')) return;
                setShowComments(true);
              }}
              style={styles.actionBtn}
            >
              <MessageCircle size={18} color={colors.textSecondary} />
              <Text style={[Typography.labelMedium, { color: colors.textSecondary, marginTop: 2 }]}>Comentar</Text>
            </Pressable>
            <Pressable onPress={handleShare} style={styles.actionBtn}>
              <Share2 size={18} color={colors.textSecondary} />
              <Text style={[Typography.labelMedium, { color: colors.textSecondary, marginTop: 2 }]}>Compartir</Text>
            </Pressable>
            <Pressable onPress={() => setOptionsVisible(true)} style={styles.actionBtn}>
              <MoreHorizontal size={18} color={colors.textSecondary} />
              <Text style={[Typography.labelMedium, { color: colors.textSecondary, marginTop: 2 }]}>Más</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <ReactionPicker
        visible={reactionPickerVisible}
        onClose={() => setReactionPickerVisible(false)}
        title={
          reactionTarget === 'original'
            ? 'Reaccionar al original'
            : isRepost
              ? `Reaccionar a ${livePost.authorName}`
              : 'Elige una reacción'
        }
        onSelect={(emoji) => {
          if (!requireAuth('reaccionar')) return;
          applyReaction(reactionTarget, emoji);
          notificationSuccess();
        }}
        onRemove={() => {
          if (!requireAuth('reaccionar')) return;
          removeReaction(reactionTarget);
        }}
        currentEmoji={reactionTarget === 'original' ? originalUserReaction : userReaction}
      />
    </Modal>

      <PostOptionsSheet
        visible={optionsVisible}
        onClose={() => setOptionsVisible(false)}
        options={optionItems}
      />

      <PostShareSheet
        visible={shareVisible}
        onClose={() => setShareVisible(false)}
        post={livePost}
        canRepost={canRepost}
        canShareToFriends={canShareToFriends}
        onShareToFriends={() => setFriendsShareVisible(true)}
        onRepost={handleRepost}
        onShareExternal={async () => {
          if (!requireAuth('compartir publicaciones')) return;
          await sharePost(shareAuthorName, postText);
          notificationSuccess();
        }}
        onCopy={async () => {
          if (!requireAuth('copiar publicaciones')) return;
          await copyPostText(postText);
          notificationSuccess();
        }}
      />

      <ShareToFriendsSheet
        visible={friendsShareVisible}
        onClose={() => setFriendsShareVisible(false)}
        post={livePost}
      />
    </>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderBottomWidth: 0.5,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  headerIconBtn: { padding: Spacing.xs },
  content: { padding: Spacing.xl, paddingBottom: Spacing.lg },
  authorRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  initials: { alignItems: 'center', justifyContent: 'center' },
  fullImage: {
    width: '100%',
    height: 280,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.lg,
  },
  pollBox: { marginTop: Spacing.lg, gap: Spacing.sm },
  pollOption: {
    borderWidth: 1.5,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  pollFill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  sectionDivider: {
    marginTop: Spacing.xl,
    paddingTop: Spacing.lg,
    borderTopWidth: 0.5,
  },
  inlineReactBtn: {
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignSelf: 'flex-start',
  },
  commentsSection: { marginTop: Spacing.xl, paddingTop: Spacing.lg, borderTopWidth: 0.5 },
  comment: { padding: Spacing.md, borderRadius: BorderRadius.lg, marginBottom: Spacing.sm },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: 0.5,
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    paddingVertical: Spacing.sm,
    borderTopWidth: 0.5,
  },
  actionBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.xs, minWidth: 0 },
  actionEmoji: { fontSize: 20, lineHeight: 24 },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  menuSheet: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.xl,
    paddingBottom: Spacing['3xl'],
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
});
