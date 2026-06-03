import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput } from 'react-native';
import { Image } from 'expo-image';
import { Reply } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { PostComment } from '@/types';
import { getInitials } from '@/utils';
import { openUserProfile } from '@/utils/userNavigation';

interface CommentThreadProps {
  comments: PostComment[];
  onSubmit: (text: string, parentId?: string) => void;
  onRequireAuth?: () => boolean;
  placeholder?: string;
}

function groupComments(comments: PostComment[]) {
  const roots = comments.filter((c) => !c.parentId);
  const repliesMap = new Map<string, PostComment[]>();
  comments
    .filter((c) => c.parentId)
    .forEach((reply) => {
      const list = repliesMap.get(reply.parentId!) ?? [];
      list.push(reply);
      repliesMap.set(reply.parentId!, list);
    });
  return { roots, repliesMap };
}

export const CommentThread: React.FC<CommentThreadProps> = ({
  comments,
  onSubmit,
  onRequireAuth,
  placeholder = 'Escribe un comentario...',
}) => {
  const { colors } = useTheme();
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<PostComment | null>(null);
  const { roots, repliesMap } = useMemo(() => groupComments(comments), [comments]);

  const submit = () => {
    if (onRequireAuth && !onRequireAuth()) return;
    const value = text.trim();
    if (!value) return;
    onSubmit(value, replyTo?.id);
    setText('');
    setReplyTo(null);
  };

  const renderComment = (comment: PostComment, isReply = false) => (
    <View
      key={comment.id}
      style={[
        styles.commentBlock,
        isReply && styles.replyBlock,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Pressable onPress={() => openUserProfile(comment.authorId)} style={styles.authorRow}>
        {comment.authorAvatar ? (
          <Image source={{ uri: comment.authorAvatar }} style={styles.miniAvatar} contentFit="cover" />
        ) : (
          <View style={[styles.miniAvatar, styles.initials, { backgroundColor: colors.primary }]}>
            <Text style={[Typography.labelMedium, { color: '#FFF', fontSize: 10 }]}>
              {getInitials(comment.authorName)}
            </Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={[Typography.labelLarge, { color: colors.primary }]}>{comment.authorName}</Text>
          <Text style={[Typography.labelMedium, { color: colors.textMuted }]}>{comment.timestamp}</Text>
        </View>
      </Pressable>
      <Text style={[Typography.bodyMedium, { color: colors.text, marginTop: 4 }]}>{comment.text}</Text>
      <Pressable
        onPress={() => {
          if (onRequireAuth && !onRequireAuth()) return;
          setReplyTo(comment);
        }}
        style={styles.replyBtn}
      >
        <Reply size={14} color={colors.textMuted} />
        <Text style={[Typography.labelMedium, { color: colors.textMuted, marginLeft: 4 }]}>Responder</Text>
      </Pressable>
      {(repliesMap.get(comment.id) ?? []).map((reply) => renderComment(reply, true))}
    </View>
  );

  return (
    <View>
      {roots.map((comment) => renderComment(comment))}

      {replyTo ? (
        <Text style={[Typography.labelMedium, { color: colors.primary, marginBottom: Spacing.xs }]}>
          Respondiendo a {replyTo.authorName}
          {' · '}
          <Text onPress={() => setReplyTo(null)} style={{ color: colors.textMuted }}>
            Cancelar
          </Text>
        </Text>
      ) : null}

      <View style={styles.inputRow}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={replyTo ? `Responder a ${replyTo.authorName}...` : placeholder}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text, backgroundColor: colors.card, borderColor: colors.border }]}
        />
        <Pressable onPress={submit} style={[styles.sendBtn, { backgroundColor: colors.primary }]}>
          <Text style={[Typography.labelMedium, { color: '#FFF' }]}>Enviar</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  commentBlock: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  replyBlock: {
    marginLeft: Spacing.lg,
    marginTop: Spacing.sm,
  },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  miniAvatar: { width: 32, height: 32, borderRadius: 16 },
  initials: { alignItems: 'center', justifyContent: 'center' },
  replyBtn: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.sm },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.sm },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
  },
  sendBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
});
