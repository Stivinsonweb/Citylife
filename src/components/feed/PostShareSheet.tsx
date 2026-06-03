import React from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import { X, Repeat2, Share2, Copy, Users } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { CitizenPost } from '@/types';
import { runAfterModalClose } from '@/utils/feedback';

interface PostShareSheetProps {
  visible: boolean;
  onClose: () => void;
  post: CitizenPost;
  onRepost: () => void;
  onShareExternal: () => void;
  onCopy: () => void;
  onShareToFriends?: () => void;
  canRepost?: boolean;
  canShareToFriends?: boolean;
}

export const PostShareSheet: React.FC<PostShareSheetProps> = ({
  visible,
  onClose,
  post,
  onRepost,
  onShareExternal,
  onCopy,
  onShareToFriends,
  canRepost = true,
  canShareToFriends = true,
}) => {
  const { colors } = useTheme();

  const options = [
    {
      icon: Users,
      label: 'Enviar a amigos',
      onPress: onShareToFriends,
      disabled: !canShareToFriends || !onShareToFriends,
    },
    {
      icon: Repeat2,
      label: 'Republicar en mi perfil',
      onPress: onRepost,
      disabled: !canRepost,
    },
    {
      icon: Share2,
      label: 'Compartir externamente',
      onPress: onShareExternal,
    },
    {
      icon: Copy,
      label: 'Copiar texto',
      onPress: onCopy,
    },
  ];

  const handleOption = (onPress?: () => void, disabled?: boolean) => {
    if (disabled || !onPress) return;
    onClose();
    runAfterModalClose(onPress);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" />
        <View style={[styles.sheet, { backgroundColor: colors.card }]}>
          <View style={styles.header}>
            <Text style={[Typography.titleMedium, { color: colors.text }]}>Compartir</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <X size={20} color={colors.textMuted} />
            </Pressable>
          </View>
          {options.map((option) => {
            const Icon = option.icon;
            return (
              <Pressable
                key={option.label}
                onPress={() => handleOption(option.onPress, option.disabled)}
                disabled={option.disabled}
                style={({ pressed }) => [
                  styles.option,
                  { borderColor: colors.border },
                  option.disabled && styles.optionDisabled,
                  pressed && !option.disabled && { opacity: 0.75 },
                ]}
              >
                <View style={[styles.iconWrap, { backgroundColor: colors.surface }]}>
                  <Icon size={20} color={option.disabled ? colors.textMuted : colors.primary} />
                </View>
                <Text style={[Typography.bodyLarge, { color: option.disabled ? colors.textMuted : colors.text, flex: 1, marginLeft: Spacing.md }]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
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
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionDisabled: { opacity: 0.45 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
