import React from 'react';
import { Pressable, StyleSheet, Text, View, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkles } from 'lucide-react-native';
import { router, Href } from 'expo-router';
import { MODULE_ROUTES } from '@/constants/routes';
import { Typography, BorderRadius } from '@/theme';
import { impactMedium } from '@/utils/haptics';

export const CityAIFloatingButton: React.FC = () => {
  const handlePress = () => {
    impactMedium();
    router.push(MODULE_ROUTES.cityai as Href);
  };

  return (
    <Pressable onPress={handlePress} style={styles.wrapper} accessibilityLabel="CityAI">
      <LinearGradient colors={['#7C3AED', '#0057FF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.button}>
        <Sparkles size={22} color="#FFF" strokeWidth={2.5} />
      </LinearGradient>
      <View style={styles.labelWrap}>
        <Text style={styles.label}>CityAI</Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    right: 16,
    bottom: Platform.OS === 'ios' ? 100 : 82,
    alignItems: 'center',
    zIndex: 999,
    elevation: 999,
  },
  button: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
  labelWrap: {
    marginTop: 4,
    backgroundColor: 'rgba(15,23,42,0.85)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  label: {
    ...Typography.labelMedium,
    color: '#FFF',
    fontSize: 10,
  },
});
