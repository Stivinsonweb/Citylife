import React, { type ComponentType } from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import { X } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { runAfterModalClose } from '@/utils/feedback';

export interface PostMenuOption {
  icon: ComponentType<{ size?: number; color?: string }>;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  destructive?: boolean;
}

interface PostOptionsSheetProps {
  visible: boolean;
  onClose: () => void;
  options: PostMenuOption[];
}

export const PostOptionsSheet: React.FC<PostOptionsSheetProps> = ({ visible, onClose, options }) => {
  const { colors } = useTheme();

  const handleOption = (option: PostMenuOption) => {
    if (option.disabled) return;
    onClose();
    runAfterModalClose(option.onPress);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar menú" />
        <View style={[styles.sheet, { backgroundColor: colors.card }]}>
          <View style={styles.header}>
            <Text style={[Typography.titleMedium, { color: colors.text }]}>Opciones</Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Cerrar">
              <X size={20} color={colors.textMuted} />
            </Pressable>
          </View>
          {options.map((option) => {
            const Icon = option.icon;
            return (
              <Pressable
                key={option.label}
                onPress={() => handleOption(option)}
                disabled={option.disabled}
                style={({ pressed }) => [
                  styles.menuItem,
                  option.disabled && styles.menuItemDisabled,
                  pressed && !option.disabled && { opacity: 0.7 },
                ]}
              >
                <Icon size={20} color={option.destructive ? colors.emergency : colors.textSecondary} />
                <Text
                  style={[
                    Typography.bodyLarge,
                    {
                      color: option.destructive ? colors.emergency : colors.text,
                      marginLeft: Spacing.md,
                    },
                  ]}
                >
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
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.xl,
    paddingBottom: Spacing['3xl'],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  menuItemDisabled: {
    opacity: 0.45,
  },
});
