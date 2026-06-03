import '../global.css';

import React, { useEffect, useCallback } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { PaperProvider, MD3DarkTheme, MD3LightTheme } from 'react-native-paper';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import { useAuthStore, useThemeStore, useNotificationStore } from '@/store';
import { usePostsStore } from '@/store/postsStore';
import { useLocationStore } from '@/store/locationStore';
import { Colors } from '@/theme';
import { chocoImageService } from '@/services/chocoImageService';
import { chocoDataService } from '@/services/chocoDataService';
import { ensureFreshAppData } from '@/services/appDataResetService';
import { supabaseAuthService } from '@/services/supabaseAuthService';

SplashScreen.preventAutoHideAsync();

const paperLight = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: Colors.primary,
    secondary: Colors.secondary,
    background: Colors.light.background,
    surface: Colors.light.surface,
  },
};

const paperDark = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: Colors.primary,
    secondary: Colors.secondary,
    background: Colors.dark.background,
    surface: Colors.dark.surface,
  },
};

export default function RootLayout() {
  const hydrateAuth = useAuthStore((s) => s.hydrate);
  const hydrateTheme = useThemeStore((s) => s.hydrate);
  const hydrateNotifications = useNotificationStore((s) => s.hydrate);
  const hydratePosts = usePostsStore((s) => s.hydrate);
  const colorScheme = useThemeStore((s) => s.colorScheme) ?? 'dark';
  const isLoading = useAuthStore((s) => s.isLoading);

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    const boot = async () => {
      await ensureFreshAppData();
      if (supabaseAuthService.isEnabled()) {
        await supabaseAuthService.signOut();
      }
      await hydrateAuth();
      hydrateTheme();
      hydrateNotifications();
      hydratePosts();
      const userCity = useAuthStore.getState().user?.city;
      await useLocationStore.getState().hydrate(userCity);
      chocoImageService.clearCache().catch(() => undefined);
      chocoImageService.prefetchAll().catch(() => undefined);
      chocoDataService.prefetchAll().catch(() => undefined);
    };
    boot();
  }, [hydrateAuth, hydrateTheme, hydrateNotifications, hydratePosts]);

  const onLayoutReady = useCallback(async () => {
    if (fontsLoaded && !isLoading) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded, isLoading]);

  useEffect(() => {
    onLayoutReady();
  }, [onLayoutReady]);

  if (!fontsLoaded || isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.dark.background }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PaperProvider theme={colorScheme === 'dark' ? paperDark : paperLight}>
        <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="splash" />
          <Stack.Screen name="welcome" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(modules)" />
          <Stack.Screen name="(panel)" />
        </Stack>
      </PaperProvider>
    </GestureHandlerRootView>
  );
}
