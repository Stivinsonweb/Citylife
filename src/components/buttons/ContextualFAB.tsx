import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Plus, MapPin, Sparkles } from 'lucide-react-native';
import { impactMedium } from '@/utils/haptics';

type TabKey = 'home' | 'explore' | 'map' | 'chat' | 'profile';

interface ContextualFABProps {
  activeTab: TabKey;
  onPress: () => void;
}

const fabConfig: Record<TabKey, { icon: typeof Plus; label: string }> = {
  home: { icon: Sparkles, label: 'CityAI' },
  explore: { icon: Plus, label: 'Explorar' },
  map: { icon: MapPin, label: 'Ubicación' },
  chat: { icon: Plus, label: 'Nuevo chat' },
  profile: { icon: Plus, label: 'Editar' },
};

export const ContextualFAB: React.FC<ContextualFABProps> = ({ activeTab, onPress }) => {
  const config = fabConfig[activeTab];
  const Icon = config.icon;

  const handlePress = () => {
    impactMedium();
    onPress();
  };

  return (
    <Pressable onPress={handlePress} style={styles.container}>
      <LinearGradient
        colors={['#0057FF', '#00C2FF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <Icon size={26} color="#FFF" strokeWidth={2.5} />
      </LinearGradient>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 90,
    alignSelf: 'center',
    borderRadius: 28,
    shadowColor: '#0057FF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  gradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
