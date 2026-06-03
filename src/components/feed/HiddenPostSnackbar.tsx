import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';

interface HiddenPostSnackbarProps {
  visible: boolean;
  onUndo: () => void;
  onDismiss: () => void;
}

export const HiddenPostSnackbar: React.FC<HiddenPostSnackbarProps> = ({ visible, onUndo, onDismiss }) => {
  const { colors } = useTheme();

  if (!visible) return null;

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <View style={[styles.bar, { backgroundColor: colors.text }]}>
        <Text style={[Typography.bodyMedium, styles.message]}>Publicación oculta</Text>
        <Pressable onPress={onUndo} hitSlop={8} style={styles.undoBtn}>
          <Text style={[Typography.labelLarge, { color: colors.primary }]}>Deshacer</Text>
        </Pressable>
        <Pressable onPress={onDismiss} hitSlop={8}>
          <Text style={[Typography.labelMedium, { color: 'rgba(255,255,255,0.7)' }]}>✕</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: Spacing.xl,
    right: Spacing.xl,
    bottom: 100,
    zIndex: 50,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
  },
  message: {
    color: '#FFF',
    flex: 1,
  },
  undoBtn: {
    paddingHorizontal: Spacing.sm,
  },
});
