import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { RepostReference } from '@/types';
import { summarizeReactions } from '@/constants/reactions';
import { openUserProfile } from '@/utils/userNavigation';

interface RepostEmbedProps {
  repost: RepostReference;
  compact?: boolean;
  originalReactionCount?: number;
  originalUserReaction?: string;
  originalReactions?: Record<string, string>;
  onOpenOriginal?: () => void;
  onReactOriginal?: () => void;
}

export const RepostEmbed: React.FC<RepostEmbedProps> = ({
  repost,
  compact = false,
  originalReactionCount = 0,
  originalUserReaction,
  originalReactions,
  onOpenOriginal,
  onReactOriginal,
}) => {
  const { colors } = useTheme();
  const originalSummary = summarizeReactions(originalReactions);

  return (
    <View
      style={[
        styles.embed,
        {
          borderColor: colors.border,
          backgroundColor: colors.surface,
          marginTop: compact ? Spacing.sm : Spacing.md,
        },
      ]}
    >
      <Pressable onPress={onOpenOriginal ?? (() => openUserProfile(repost.authorId))}>
        <Text style={[Typography.labelMedium, { color: colors.textSecondary }]}>
          {repost.authorName} · {repost.authorCity}
        </Text>
        <Text
          style={[Typography.bodyMedium, { color: colors.text, marginTop: Spacing.xs }]}
          numberOfLines={compact ? 3 : 8}
        >
          {repost.content}
        </Text>
        {repost.image ? (
          <Image
            source={{ uri: repost.image }}
            style={[styles.image, { height: compact ? 120 : 160 }]}
            contentFit="cover"
          />
        ) : null}
      </Pressable>

      {onReactOriginal ? (
        <View style={[styles.originalActions, { borderTopColor: colors.border }]}>
          <Pressable onPress={onReactOriginal} style={styles.likeBtn}>
            <Text style={styles.likeEmoji}>{originalUserReaction ?? '👍'}</Text>
            <Text
              style={[
                Typography.labelMedium,
                { color: originalUserReaction ? colors.primary : colors.textSecondary },
              ]}
            >
              Me gusta
            </Text>
          </Pressable>
          {originalReactionCount > 0 ? (
            <Text style={[Typography.bodySmall, { color: colors.textMuted }]}>
              {originalSummary || '👍'} · {originalReactionCount}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  embed: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    borderRadius: BorderRadius.md,
    marginTop: Spacing.sm,
  },
  originalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  likeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  likeEmoji: { fontSize: 18, lineHeight: 22 },
});
