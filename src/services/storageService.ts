import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/constants';
import { User } from '@/types';

export const storageService = {
  async getItem<T>(key: string): Promise<T | null> {
    try {
      const value = await AsyncStorage.getItem(key);
      return value ? (JSON.parse(value) as T) : null;
    } catch {
      return null;
    }
  },

  async setItem<T>(key: string, value: T): Promise<void> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      const name = error instanceof Error ? error.name : '';
      const message = error instanceof Error ? error.message : String(error);
      if (
        name === 'QuotaExceededError' ||
        message.includes('quota') ||
        message.includes('exceeded') ||
        message.includes('máximo') ||
        message.includes("Failed to execute 'setItem'") ||
        message.includes('setItem on')
      ) {
        throw new Error(
          'El navegador no puede guardar más datos (almacenamiento lleno). Publica con Supabase activo o limpia datos del sitio.',
        );
      }
      throw error;
    }
  },

  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
  },

  async isOnboardingComplete(): Promise<boolean> {
    const value = await AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETE);
    return value === 'true';
  },

  async setOnboardingComplete(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETE, 'true');
  },

  async getUser(): Promise<User | null> {
    return this.getItem<User>(STORAGE_KEYS.USER_DATA);
  },

  async saveUser(user: User): Promise<void> {
    await this.setItem(STORAGE_KEYS.USER_DATA, user);
  },

  async clearAuth(): Promise<void> {
    await Promise.all([
      AsyncStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN),
      AsyncStorage.removeItem(STORAGE_KEYS.USER_DATA),
    ]);
  },
};
