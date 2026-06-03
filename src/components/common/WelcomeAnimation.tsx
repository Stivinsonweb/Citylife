import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import { BrandLogo } from '@/components/common/BrandLogo';
import { APP_TAGLINE } from '@/constants';
import { Spacing } from '@/theme';

interface WelcomeAnimationProps {
  onFinish?: () => void;
  durationMs?: number;
}

export const WelcomeAnimation: React.FC<WelcomeAnimationProps> = ({
  onFinish,
  durationMs = 2500,
}) => {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.9);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
    scale.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });

    const timer = setTimeout(() => onFinish?.(), durationMs);
    return () => clearTimeout(timer);
  }, [durationMs, onFinish, opacity, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, animatedStyle]}>
        <BrandLogo size="lg" showName showTagline tagline={APP_TAGLINE} />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  content: { alignItems: 'center', zIndex: 1, paddingHorizontal: Spacing.xl },
});
