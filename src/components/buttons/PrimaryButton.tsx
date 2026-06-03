import React from 'react';
import { Pressable, Text, StyleSheet, ActivityIndicator, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Typography, BorderRadius, Spacing } from '@/theme';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  style?: ViewStyle;
  disabled?: boolean;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  label,
  onPress,
  loading = false,
  variant = 'primary',
  style,
  disabled = false,
}) => {
  if (variant === 'primary') {
    return (
      <Pressable
        onPress={onPress}
        disabled={disabled || loading}
        style={({ pressed }) => [styles.base, { opacity: pressed ? 0.9 : disabled ? 0.5 : 1 }, style]}
      >
        <LinearGradient
          colors={['#0057FF', '#00C2FF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.gradient}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={[Typography.labelLarge, styles.primaryText]}>{label}</Text>
          )}
        </LinearGradient>
      </Pressable>
    );
  }

  const variantStyles = {
    secondary: { bg: '#0F172A', text: '#FFF' },
    outline: { bg: 'transparent', text: '#0057FF', border: '#0057FF' },
    ghost: { bg: 'transparent', text: '#0057FF' },
  }[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        styles.solid,
        {
          backgroundColor: variantStyles.bg,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          borderColor: 'border' in variantStyles ? variantStyles.border : undefined,
          opacity: pressed ? 0.9 : disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variantStyles.text} />
      ) : (
        <Text style={[Typography.labelLarge, { color: variantStyles.text }]}>{label}</Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  gradient: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  solid: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  primaryText: { color: '#FFF' },
});
