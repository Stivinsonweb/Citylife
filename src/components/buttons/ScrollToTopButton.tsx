import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronUp } from 'lucide-react-native';
import { impactMedium } from '@/utils/haptics';

interface ScrollToTopButtonProps {
  visible: boolean;
  onPress: () => void;
  bottom?: number;
  inline?: boolean;
}

export const ScrollToTopButton: React.FC<ScrollToTopButtonProps> = ({
  visible,
  onPress,
  bottom = 160,
  inline = false,
}) => {
  if (!visible) return null;

  const handlePress = () => {
    impactMedium();
    onPress();
  };

  return (
    <Pressable onPress={handlePress} style={inline ? styles.inlineContainer : [styles.container, { bottom }]}>
      <LinearGradient colors={['#0057FF', '#00C2FF']} style={styles.gradient}>
        <ChevronUp size={24} color="#FFF" strokeWidth={2.5} />
      </LinearGradient>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 20,
    borderRadius: 24,
    shadowColor: '#0057FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 20,
  },
  inlineContainer: {
    borderRadius: 24,
    shadowColor: '#0057FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  gradient: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
