import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { Home, Compass, Map, MessageCircle, UserRound } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { CityAIFloatingButton } from '@/components/buttons/CityAIFloatingButton';
import { Spacing } from '@/theme';

export default function TabsLayout() {
  const { colors, shadows } = useTheme();

  return (
    <View style={styles.container}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: {
            backgroundColor: colors.tabBar,
            borderTopColor: colors.border,
            borderTopWidth: 0.5,
            height: Platform.OS === 'ios' ? 88 : 68,
            paddingTop: Spacing.sm,
            paddingBottom: Platform.OS === 'ios' ? 28 : Spacing.md,
            ...shadows.md,
          },
          tabBarLabelStyle: {
            fontFamily: 'Inter_500Medium',
            fontSize: 11,
            marginTop: 2,
          },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: ({ color, size }) => <Home size={size} color={color} strokeWidth={2} /> }} />
        <Tabs.Screen name="explore" options={{ title: 'Explorar', tabBarIcon: ({ color, size }) => <Compass size={size} color={color} strokeWidth={2} /> }} />
        <Tabs.Screen name="map" options={{ title: 'Mapa', tabBarIcon: ({ color, size }) => <Map size={size} color={color} strokeWidth={2} /> }} />
        <Tabs.Screen name="chat" options={{ title: 'Chat', tabBarIcon: ({ color, size }) => <MessageCircle size={size} color={color} strokeWidth={2} /> }} />
        <Tabs.Screen name="profile" options={{ title: 'Perfil', tabBarIcon: ({ color, size }) => <UserRound size={size} color={color} strokeWidth={2} /> }} />
      </Tabs>
      <CityAIFloatingButton />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
