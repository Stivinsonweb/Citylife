import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/constants';
import { MerchantStore } from '@/types';
import { withSupabase } from '@/services/withSupabase';
import { merchantSupabase } from '@/services/supabase/merchantSupabase';

export const merchantService = {
  async getStore(userId: string): Promise<MerchantStore | null> {
    return withSupabase(
      async () => {
        const raw = await AsyncStorage.getItem(STORAGE_KEYS.MERCHANT_STORE);
        if (!raw) return null;
        const store = JSON.parse(raw) as MerchantStore;
        return store.userId === userId ? store : null;
      },
      () => merchantSupabase.getStore(userId),
    );
  },

  async saveStore(store: MerchantStore): Promise<void> {
    return withSupabase(
      async () => {
        await AsyncStorage.setItem(STORAGE_KEYS.MERCHANT_STORE, JSON.stringify(store));
      },
      () => merchantSupabase.saveStore(store),
    );
  },
};
