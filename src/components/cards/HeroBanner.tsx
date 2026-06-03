import React from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from 'lucide-react-native';
import { Typography, BorderRadius, Spacing } from '@/theme';

const { width } = Dimensions.get('window');

interface HeroBannerProps {
  title: string;
  subtitle: string;
  image: string;
  cta: string;
  onPress?: () => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ title, subtitle, image, cta, onPress }) => (
  <Pressable onPress={onPress} style={styles.container}>
    <Image source={{ uri: image }} style={styles.image} contentFit="cover" transition={400} />
    <LinearGradient
      colors={['rgba(15, 23, 42, 0.2)', 'rgba(0, 87, 255, 0.85)']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradient}
    />
    <View style={styles.content}>
      <Text style={[Typography.displayMedium, { color: '#FFF' }]}>{title}</Text>
      <Text style={[Typography.bodyMedium, { color: 'rgba(255,255,255,0.85)', marginTop: 6 }]}>
        {subtitle}
      </Text>
      <View style={styles.cta}>
        <Text style={[Typography.labelLarge, { color: '#FFF' }]}>{cta}</Text>
        <ChevronRight size={18} color="#FFF" />
      </View>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  container: {
    height: 200,
    marginHorizontal: Spacing.xl,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    marginBottom: Spacing['2xl'],
  },
  image: { ...StyleSheet.absoluteFillObject },
  gradient: { ...StyleSheet.absoluteFillObject },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: Spacing.xl,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.lg,
    gap: 4,
  },
});
