import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/constants';
import { authService } from '@/services/authService';

/** Incrementar cuando se deba vaciar datos demo en todos los dispositivos. */
export const APP_DATA_VERSION = 'real-data-v1';

const VERSION_KEY = '@citylife/app_data_version';

const CONTENT_KEYS: string[] = [
  STORAGE_KEYS.CHAT_CONVERSATIONS,
  STORAGE_KEYS.CHAT_MESSAGES,
  STORAGE_KEYS.FRIENDSHIPS,
  STORAGE_KEYS.BLOCKED_USERS,
  STORAGE_KEYS.USER_REPORTS,
  STORAGE_KEYS.USER_PRESENCE,
  STORAGE_KEYS.NOTIFICATIONS,
  STORAGE_KEYS.MAP_PLACES,
  STORAGE_KEYS.MAP_PLACES_CACHE_TIME,
  STORAGE_KEYS.CITIZEN_POSTS,
  STORAGE_KEYS.HIDDEN_POSTS,
  STORAGE_KEYS.RECOVERY_CODES,
  STORAGE_KEYS.USER_EVENTS,
  STORAGE_KEYS.USER_TOURISM,
  STORAGE_KEYS.WALLET_BALANCE,
  STORAGE_KEYS.WALLET_TRANSACTIONS,
  STORAGE_KEYS.CART_ITEMS,
  STORAGE_KEYS.INCIDENT_REPORTS,
  STORAGE_KEYS.MERCHANT_STORE,
  STORAGE_KEYS.USERS_REGISTRY,
  STORAGE_KEYS.AUTH_TOKEN,
  STORAGE_KEYS.USER_DATA,
  STORAGE_KEYS.ONBOARDING_COMPLETE,
];

/**
 * Borra publicaciones, chat, notificaciones, wallet, eventos, turismo, mapa en caché, etc.
 * Deja solo el superadmin en el registro local para poder entrar.
 */
export async function resetAllAppContent(): Promise<void> {
  const allKeys = await AsyncStorage.getAllKeys();
  const citylifeKeys = allKeys.filter(
    (k) =>
      k.startsWith('@citylife/') ||
      k.startsWith(STORAGE_KEYS.USER_SETTINGS) ||
      k.startsWith(STORAGE_KEYS.CHOCO_IMAGES),
  );

  const toRemove = [...new Set([...CONTENT_KEYS, ...citylifeKeys])];
  if (toRemove.length > 0) {
    await AsyncStorage.multiRemove(toRemove);
  }

  authService.resetRegistryCache();
  await authService.ensureSeed();
}

export async function ensureFreshAppData(): Promise<boolean> {
  const current = await AsyncStorage.getItem(VERSION_KEY);
  if (current === APP_DATA_VERSION) return false;

  await resetAllAppContent();
  await AsyncStorage.setItem(VERSION_KEY, APP_DATA_VERSION);
  return true;
}
