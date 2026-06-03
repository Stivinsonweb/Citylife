import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { ScreenLayout } from '@/components/layouts/ScreenLayout';
import { useTheme, useResponsiveLayout } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';

interface ModuleScreenProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  headerColor?: string;
  scrollable?: boolean;
}

export const ModuleScreen: React.FC<ModuleScreenProps> = ({
  title,
  subtitle,
  children,
  headerColor,
  scrollable = true,
}) => {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsiveLayout();

  return (
    <ScreenLayout scrollable={scrollable} edges={['top']}>
      <View style={[styles.header, { backgroundColor: headerColor ?? colors.background, paddingHorizontal: horizontalPadding }]}>
        <Pressable onPress={() => router.back()} style={[styles.back, { backgroundColor: colors.card }]}>
          <ChevronLeft size={22} color={colors.text} />
        </Pressable>
        <Text style={[Typography.headlineLarge, { color: colors.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[Typography.bodyMedium, { color: colors.textSecondary, marginTop: 4 }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.content}>{children}</View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  content: {
    paddingBottom: 48,
  },
});
