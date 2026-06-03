import React from 'react';
import { View, StyleSheet, Platform, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { ColorScheme } from '@/theme';
import { BorderRadius, Spacing } from '@/theme';

interface GlassPanelProps {
  children: React.ReactNode;
  colorScheme: ColorScheme;
  style?: ViewStyle;
}

export const GlassPanel: React.FC<GlassPanelProps> = ({ children, colorScheme, style }) => {
  if (Platform.OS === 'web') {
    return (
      <View
        style={[
          styles.webPanel,
          { backgroundColor: colorScheme === 'dark' ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.92)' },
          style,
        ]}
      >
        {children}
      </View>
    );
  }

  return (
    <BlurView intensity={80} tint={colorScheme} style={[styles.blur, style]}>
      {children}
    </BlurView>
  );
};

const styles = StyleSheet.create({
  blur: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  webPanel: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.2)',
  },
});
