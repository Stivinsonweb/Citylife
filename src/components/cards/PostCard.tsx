import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
} from 'react-native';
import { router, Href } from 'expo-router';
import { Image } from 'expo-image';
import {
  MessageCircle,
  Flag,
  MoreHorizontal,
  Copy,
  EyeOff,
  Trash2,
  Share2,
} from 'lucide-react-native';
import { useTheme, useRequireAuth, useResponsiveLayout } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { CitizenPost } from '@/types';
import { summarizeReactions } from '@/constants/reactions';
import { getInitials } from '@/utils';
import { notificationSuccess } from '@/utils/haptics';
import { PostDetailModal } from '@/components/feed/PostDetailModal';
import { ReactionPicker } from '@/components/feed/ReactionPicker';
import { copyPostText, sharePost } from '@/utils/postActions';
import { openUserProfile } from '@/utils/userNavigation';
import { CommentThread } from '@/components/feed/CommentThread';
import { RepostEmbed } from '@/components/feed/RepostEmbed';
import { PostShareSheet } from '@/components/feed/PostShareSheet';
import { ShareToFriendsSheet } from '@/components/feed/ShareToFriendsSheet';
import { PostOptionsSheet, PostMenuOption } from '@/components/feed/PostOptionsSheet';
import { confirmAction } from '@/utils/feedback';
import { formatPostDisplayTimestamp } from '@/utils/colombianTime';
import { getReactionCount, getCommentCount } from '@/utils/postEngagement';
import { usePostsStore } from '@/store/postsStore';
import { useAuthStore } from '@/store';
import { isGuestUser } from '@/utils/roles';

interface PostCardProps {
  post: CitizenPost;
  currentUserId: string;
  onReact: (emoji: string) => void;
  onReactToPost?: (postId: string, emoji: string) => void;
  onVotePoll?: (optionId: string) => void;
  onComment: (text: string, parentId?: string) => void;
  onCommentToPost?: (postId: string, text: string, parentId?: string) => void;
  onReport: () => void;
  onHide: () => void;
  onRepost?: () => void | Promise<boolean>;
  onDelete?: () => void;
  requireAuthForActions?: boolean;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  currentUserId,
  onReact,
  onReactToPost,
  onVotePoll,
  onComment,
  onCommentToPost,
  onReport,
  onHide,
  onRepost,
  onDelete,
  requireAuthForActions = true,
}) => {
  const { colors, shadows } = useTheme();
  const { horizontalPadding } = useResponsiveLayout();
  const { isGuest, requireAuth } = useRequireAuth();
  const livePost = usePostsStore((s) => s.posts.find((p) => p.id === post.id) ?? post);
  const originalPost = usePostsStore((s) =>
    livePost.repostOf ? s.posts.find((p) => p.id === livePost.repostOf!.postId) : undefined,
  );
  const [showComments, setShowComments] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [reactionPickerVisible, setReactionPickerVisible] = useState(false);
  const [reactionTarget, setReactionTarget] = useState<'wrapper' | 'original'>('wrapper');
  const [shareVisible, setShareVisible] = useState(false);
  const [friendsShareVisible, setFriendsShareVisible] = useState(false);
  const [authHint, setAuthHint] = useState(false);
  const authUser = useAuthStore((s) => s.user);
  const canShareToFriends = Boolean(authUser && !isGuestUser(authUser));
  const liked = livePost.likes.includes(currentUserId);
  const userReaction = livePost.reactions?.[currentUserId];
  const reactionSummary = summarizeReactions(livePost.reactions);
  const reactionCount = getReactionCount(livePost);
  const commentCount = getCommentCount(livePost);
  const originalReactionCount = originalPost ? getReactionCount(originalPost) : 0;
  const originalUserReaction = originalPost?.reactions?.[currentUserId];
  const isRepost = Boolean(livePost.repostOf);
  const postTimeLabel = formatPostDisplayTimestamp(livePost);
  const isOwner = livePost.authorId === currentUserId;
  const alreadyReported = livePost.reportedBy?.includes(currentUserId);

  const showAuthHint = () => {
    setAuthHint(true);
    setTimeout(() => setAuthHint(false), 3500);
  };

  const guard = (action: string, fn: () => void | Promise<void>) => {
    if (requireAuthForActions && !requireAuth(action)) {
      showAuthHint();
      return;
    }
    void Promise.resolve(fn());
  };

  const postText =
    livePost.repostOf?.content ??
    (livePost.type === 'poll' && livePost.poll ? livePost.poll.question : livePost.content);
  const shareAuthorName = livePost.repostOf?.authorName ?? livePost.authorName;
  const canRepost = Boolean(onRepost) && livePost.authorId !== currentUserId;

  const openShareSheet = () => {
    guard('compartir publicaciones', () => setShareVisible(true));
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

  const openReactionPicker = (target: 'wrapper' | 'original' = 'wrapper') => {
    if (requireAuthForActions && !requireAuth('reaccionar')) {
      showAuthHint();
      return;
    }
    setReactionTarget(target);
    setReactionPickerVisible(true);
  };

  const openMenu = () => {
    if (requireAuthForActions && isGuest) {
      requireAuth('ver opciones de publicaciones');
      showAuthHint();
      return;
    }
    setMenuVisible(true);
  };

  const submitComment = (text: string, parentId?: string) => {
    onComment(text, parentId);
    setShowComments(true);
    notificationSuccess();
  };

  const requireCommentAuth = () => {
    if (requireAuthForActions && !requireAuth('comentar')) {
      showAuthHint();
      return false;
    }
    return true;
  };

  const handleReport = () => {
    guard('reportar publicaciones', () => {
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
    });
  };

  const handleCopy = () => {
    guard('copiar publicaciones', async () => {
      await copyPostText(postText);
      notificationSuccess();
    });
  };

  const handleShare = () => openShareSheet();

  const handleHide = () => {
    guard('ocultar publicaciones', () => {
      onHide();
    });
  };

  const handleShareQuick = () => openShareSheet();

  const handleDelete = () => {
    if (!onDelete) return;
    confirmAction(
      'Eliminar publicación',
      'Esta acción no se puede deshacer.',
      'Eliminar',
      () => {
        onDelete();
        notificationSuccess();
      },
      true,
    );
  };

  const menuOptions: PostMenuOption[] = [
    { icon: Copy, label: 'Copiar texto', onPress: handleCopy },
    { icon: Share2, label: 'Compartir', onPress: handleShare },
    {
      icon: Flag,
      label: alreadyReported ? 'Ya reportada' : 'Reportar',
      onPress: handleReport,
      disabled: alreadyReported,
    },
    { icon: EyeOff, label: 'Ocultar publicación', onPress: handleHide },
    ...(isOwner && onDelete
      ? [{ icon: Trash2, label: 'Eliminar', onPress: handleDelete, destructive: true }]
      : []),
  ];

  return (
    <View style={[styles.card, { backgroundColor: colors.card, marginHorizontal: horizontalPadding }, shadows.sm]}>
      <View style={styles.header}>
        <Pressable onPress={() => openUserProfile(post.authorId)} style={styles.authorTap}>
          {post.authorAvatar ? (
            <Image source={{ uri: post.authorAvatar }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, styles.initials, { backgroundColor: colors.primary }]}>
              <Text style={[Typography.labelLarge, { color: '#FFF' }]}>{getInitials(post.authorName)}</Text>
            </View>
          )}
          <View style={styles.headerText}>
            <Text style={[Typography.titleMedium, { color: colors.text }]}>{post.authorName}</Text>
            <Text style={[Typography.bodySmall, { color: colors.textMuted }]}>
              {post.repostOf ? 'Republicó · ' : ''}
              {post.authorCity} · {postTimeLabel}
            </Text>
          </View>
        </Pressable>
        <Pressable onPress={openMenu} hitSlop={12} style={styles.menuBtn}>
          <MoreHorizontal size={22} color={colors.text} />
        </Pressable>
      </View>

      <Pressable onPress={() => setDetailVisible(true)}>
        {post.repostOf ? (
          <>
            {post.content.trim().length > 0 ? (
              <Text style={[Typography.bodyLarge, { color: colors.text, marginTop: Spacing.md }]} numberOfLines={5}>
                {post.content}
              </Text>
            ) : null}
            <RepostEmbed
              repost={post.repostOf!}
              compact
              originalReactionCount={originalReactionCount}
              originalUserReaction={originalUserReaction}
              originalReactions={originalPost?.reactions}
              onOpenOriginal={() => setDetailVisible(true)}
              onReactOriginal={() => openReactionPicker('original')}
            />
          </>
        ) : (
          <>
            <Text
              style={[Typography.bodyLarge, { color: colors.text, marginTop: Spacing.md }]}
              numberOfLines={post.type === 'poll' ? 3 : 5}
            >
              {post.type === 'poll' && post.poll ? post.poll.question : post.content}
            </Text>

            {post.type !== 'poll' && post.image ? (
              <Image source={{ uri: post.image }} style={styles.postImage} contentFit="cover" />
            ) : null}

            {post.type === 'poll' && post.poll ? (
              <View style={styles.pollBox}>
                {post.poll.options.slice(0, 2).map((option) => {
                  const totalVotes = post.poll!.options.reduce((sum, o) => sum + o.votes.length, 0);
                  const pct = totalVotes > 0 ? Math.round((option.votes.length / totalVotes) * 100) : 0;
                  return (
                    <View
                      key={option.id}
                      style={[styles.pollOption, { borderColor: colors.border, backgroundColor: colors.surface }]}
                    >
                      <View style={[styles.pollFill, { width: `${pct}%`, backgroundColor: 'rgba(0,87,255,0.15)' }]} />
                      <Text style={[Typography.bodyMedium, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                        {option.text}
                      </Text>
                      <Text style={[Typography.labelMedium, { color: colors.textMuted }]}>{pct}%</Text>
                    </View>
                  );
                })}
                {post.poll.options.length > 2 && (
                  <Text style={[Typography.labelMedium, { color: colors.primary, marginTop: 4 }]}>
                    Toca para ver encuesta completa
                  </Text>
                )}
              </View>
            ) : null}
          </>
        )}
      </Pressable>

      {authHint ? (
        <Pressable
          onPress={() => router.push('/(auth)/login' as Href)}
          style={[styles.authHint, { backgroundColor: 'rgba(0,87,255,0.12)', borderColor: colors.primary }]}
        >
          <Text style={[Typography.labelLarge, { color: colors.primary, textAlign: 'center' }]}>
            Debes iniciar sesión para interactuar · Toca aquí
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.stats}>
        {(reactionCount > 0 || userReaction) && (
          <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>
            {reactionSummary || userReaction || '👍'} · {reactionCount}{' '}
            {reactionCount === 1 ? 'reacción' : 'reacciones'}
            {isRepost ? ` · ${livePost.authorName}` : ''}
          </Text>
        )}
        {commentCount > 0 && (
          <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>
            {commentCount} {commentCount === 1 ? 'comentario' : 'comentarios'}
          </Text>
        )}
      </View>

      <View style={[styles.actions, { borderTopColor: colors.border }]}>
        <Pressable onPress={() => openReactionPicker('wrapper')} style={styles.actionBtn}>
          <Text style={styles.actionEmoji}>{userReaction ?? '👍'}</Text>
          <Text
            style={[Typography.labelMedium, { color: liked ? colors.primary : colors.textSecondary, marginTop: 2 }]}
            numberOfLines={1}
          >
            {isRepost ? 'Me gusta' : 'Reaccionar'}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => guard('comentar', () => setShowComments((v) => !v))}
          style={styles.actionBtn}
        >
          <MessageCircle size={18} color={colors.textSecondary} />
          <Text style={[Typography.labelMedium, { color: colors.textSecondary, marginTop: 2 }]} numberOfLines={1}>
            Comentar
          </Text>
        </Pressable>
        <Pressable onPress={handleShareQuick} style={styles.actionBtn}>
          <Share2 size={18} color={colors.textSecondary} />
          <Text style={[Typography.labelMedium, { color: colors.textSecondary, marginTop: 2 }]} numberOfLines={1}>
            Compartir
          </Text>
        </Pressable>
        <Pressable onPress={openMenu} style={styles.actionBtn}>
          <MoreHorizontal size={18} color={colors.textSecondary} />
          <Text style={[Typography.labelMedium, { color: colors.textSecondary, marginTop: 2 }]} numberOfLines={1}>
            Más
          </Text>
        </Pressable>
      </View>

      {showComments && (
        <View style={[styles.comments, { borderTopColor: colors.border }]}>
          <CommentThread
            comments={livePost.comments}
            onSubmit={submitComment}
            onRequireAuth={requireCommentAuth}
          />
        </View>
      )}

      <PostOptionsSheet visible={menuVisible} onClose={() => setMenuVisible(false)} options={menuOptions} />

      <PostShareSheet
        visible={shareVisible}
        onClose={() => setShareVisible(false)}
        post={livePost}
        canRepost={canRepost}
        canShareToFriends={canShareToFriends}
        onShareToFriends={() => setFriendsShareVisible(true)}
        onRepost={handleRepost}
        onShareExternal={() => {
          guard('compartir publicaciones', async () => {
            await sharePost(shareAuthorName, postText);
            notificationSuccess();
          });
        }}
        onCopy={() => {
          guard('copiar publicaciones', async () => {
            await copyPostText(postText);
            notificationSuccess();
          });
        }}
      />

      <ShareToFriendsSheet
        visible={friendsShareVisible}
        onClose={() => setFriendsShareVisible(false)}
        post={livePost}
      />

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
        onSelect={(emoji) =>
          guard('reaccionar', () => {
            applyReaction(reactionTarget, emoji);
            notificationSuccess();
          })
        }
        onRemove={() => guard('reaccionar', () => removeReaction(reactionTarget))}
        currentEmoji={
          reactionTarget === 'original' ? originalUserReaction : userReaction
        }
      />

      <PostDetailModal
        post={livePost}
        visible={detailVisible}
        currentUserId={currentUserId}
        onClose={() => setDetailVisible(false)}
        onReact={onReact}
        onReactToPost={onReactToPost}
        onVotePoll={onVotePoll}
        onComment={onComment}
        onCommentToPost={onCommentToPost}
        onReport={onReport}
        onHide={onHide}
        onRepost={onRepost}
        onDelete={onDelete}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
    maxWidth: 560,
    alignSelf: 'center',
    width: '100%',
  },
  header: { flexDirection: 'row', alignItems: 'center' },
  authorTap: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  initials: { alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1, marginLeft: Spacing.md },
  menuBtn: { padding: Spacing.xs },
  postImage: {
    width: '100%',
    height: 200,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.md,
  },
  pollBox: { marginTop: Spacing.md, gap: Spacing.sm },
  pollOption: {
    borderWidth: 1.5,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  pollFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  authHint: {
    marginTop: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  actions: {
    flexDirection: 'row',
    borderTopWidth: 0.5,
    marginTop: Spacing.md,
    paddingTop: Spacing.xs,
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    minWidth: 0,
  },
  actionEmoji: { fontSize: 20, lineHeight: 24 },
  comments: { borderTopWidth: 0.5, marginTop: Spacing.sm, paddingTop: Spacing.sm },
});
