import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Images } from '@/constants/images';
import { Typography, Spacing } from '@/theme';

type BrandLogoSize = 'sm' | 'md' | 'lg';

interface BrandLogoProps {
  size?: BrandLogoSize;
  showName?: boolean;
  showTagline?: boolean;
  tagline?: string;
  variant?: 'light' | 'dark';
  style?: ViewStyle;
}

const SIZES: Record<BrandLogoSize, { logo: number; name: number; tagline: number }> = {
  sm: { logo: 40, name: 14, tagline: 11 },
  md: { logo: 160, name: 28, tagline: 15 },
  lg: { logo: 200, name: 32, tagline: 16 },
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showName = true,
  showTagline = false,
  tagline = 'Tu ciudad inteligente',
  variant = 'light',
  style,
}) => {
  const dims = SIZES[size];
  const nameColor = variant === 'light' ? '#FFFFFF' : '#0F172A';
  const taglineColor = variant === 'light' ? 'rgba(255,255,255,0.85)' : '#64748B';

  return (
    <View style={[styles.wrap, style]}>
      <Image source={Images.logo} style={{ width: dims.logo, height: dims.logo }} contentFit="contain" />
      {showName && (
        <Text
          style={[
            styles.name,
            {
              fontSize: dims.name,
              letterSpacing: size === 'sm' ? 2 : 4,
              marginTop: size === 'sm' ? 0 : Spacing.sm,
              color: nameColor,
            },
          ]}
        >
          CITY LIFE
        </Text>
      )}
      {showTagline && (
        <Text style={[styles.tagline, { fontSize: dims.tagline, marginTop: Spacing.xs, color: taglineColor }]}>
          {tagline}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  name: {
    fontFamily: 'Inter_700Bold',
    textShadowColor: 'rgba(255,255,255,0.35)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  tagline: {
    fontFamily: 'Inter_500Medium',
    textAlign: 'center',
  },
});
