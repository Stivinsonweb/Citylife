import React from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { REACTION_EMOJIS } from '@/constants/reactions';

interface ReactionPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (emoji: string) => void;
  onRemove?: () => void;
  currentEmoji?: string;
  title?: string;
}

export const ReactionPicker: React.FC<ReactionPickerProps> = ({
  visible,
  onClose,
  onSelect,
  onRemove,
  currentEmoji,
  title = 'Elige una reacción',
}) => {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: colors.card }]} onPress={(e) => e.stopPropagation()}>
          <Text style={[Typography.labelLarge, { color: colors.textSecondary, marginBottom: Spacing.sm, textAlign: 'center' }]}>
            {title}
          </Text>
          <View style={styles.row}>
            {REACTION_EMOJIS.map((emoji) => (
              <Pressable
                key={emoji}
                onPress={() => {
                  onSelect(emoji);
                  onClose();
                }}
                style={[
                  styles.emojiBtn,
                  {
                    backgroundColor: currentEmoji === emoji ? 'rgba(0,87,255,0.15)' : colors.surface,
                    borderColor: currentEmoji === emoji ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={styles.emoji}>{emoji}</Text>
              </Pressable>
            ))}
          </View>
          {currentEmoji && onRemove ? (
            <Pressable
              onPress={() => {
                onRemove();
                onClose();
              }}
              style={[styles.removeBtn, { borderColor: colors.border }]}
            >
              <Text style={[Typography.labelLarge, { color: colors.textSecondary }]}>Quitar reacción</Text>
            </Pressable>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
    padding: Spacing.xl,
  },
  sheet: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    width: '100%',
    maxWidth: 340,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  emojiBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  emoji: { fontSize: 24 },
  removeBtn: {
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
});
