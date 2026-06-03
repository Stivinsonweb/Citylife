import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra as { apiUrl?: string; apiKey?: string } | undefined;

/** URL base del backend (REST/GraphQL) cuando el equipo lo despliegue. */
export const DATABASE_CONFIG = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? extra?.apiUrl ?? '',
  apiKey: process.env.EXPO_PUBLIC_API_KEY ?? extra?.apiKey ?? '',
};

export function isApiConfigured(): boolean {
  return Boolean(DATABASE_CONFIG.apiUrl.trim());
}
