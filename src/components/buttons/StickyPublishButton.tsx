import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PenLine } from 'lucide-react-native';
import { impactMedium } from '@/utils/haptics';

interface StickyPublishButtonProps {
  onPress: () => void;
  inline?: boolean;
}

export const StickyPublishButton: React.FC<StickyPublishButtonProps> = ({ onPress, inline = false }) => {
  const handlePress = () => {
    impactMedium();
    onPress();
  };

  return (
    <Pressable onPress={handlePress} style={inline ? undefined : styles.container}>
      <LinearGradient colors={['#0057FF', '#00C2FF']} style={styles.gradient}>
        <PenLine size={22} color="#FFF" strokeWidth={2.5} />
      </LinearGradient>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    borderRadius: 28,
    shadowColor: '#0057FF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 20,
  },
  gradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
