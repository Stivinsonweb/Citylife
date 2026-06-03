import React from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { WalletCard as WalletCardType } from '@/types';

const CARD_WIDTH = Dimensions.get('window').width * 0.75;

interface WalletCardProps {
  card: WalletCardType;
  onPress?: () => void;
}

export const WalletCard: React.FC<WalletCardProps> = ({ card, onPress }) => (
  <Pressable onPress={onPress} style={styles.container}>
    <LinearGradient
      colors={card.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradient}
    >
      <Text style={[Typography.labelMedium, { color: 'rgba(255,255,255,0.7)' }]}>{card.label}</Text>
      <Text style={[Typography.displayMedium, { color: '#FFF', marginTop: Spacing.sm }]}>
        {card.value}
      </Text>
      <View style={styles.decor}>
        <View style={styles.circle1} />
        <View style={styles.circle2} />
      </View>
    </LinearGradient>
  </Pressable>
);

const styles = StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    height: 160,
    marginRight: Spacing.lg,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
  },
  gradient: {
    flex: 1,
    padding: Spacing.xl,
    justifyContent: 'center',
  },
  decor: { ...StyleSheet.absoluteFillObject },
  circle1: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -30,
    right: -20,
  },
  circle2: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.05)',
    bottom: -20,
    right: 40,
  },
});
