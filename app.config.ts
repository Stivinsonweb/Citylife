import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'CityLife',
  slug: 'citylife',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'citylife',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  splash: {
    image: './assets/images/logo.png',
    resizeMode: 'contain',
    backgroundColor: '#000000',
  },
  icon: './assets/images/logo.png',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'co.choco.citylife',
    config: {
      googleMapsApiKey: 'YOUR_IOS_MAPS_KEY',
    },
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#0F172A',
    },
    package: 'co.choco.citylife',
    config: {
      googleMaps: {
        apiKey: 'YOUR_ANDROID_MAPS_KEY',
      },
    },
  },
  web: {
    bundler: 'metro',
    output: 'static',
  },
  plugins: [
    'expo-router',
    'expo-font',
    [
      'expo-splash-screen',
      {
        image: './assets/images/logo.png',
        resizeMode: 'contain',
        backgroundColor: '#000000',
      },
    ],
    'expo-asset',
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  },
};

export default config;
