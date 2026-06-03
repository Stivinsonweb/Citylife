import { MerchantStore } from '@/types';
import { requireSupabase, throwIfError } from '@/lib/supabaseHelpers';

export const merchantSupabase = {
  async getStore(userId: string): Promise<MerchantStore | null> {
    const supabase = requireSupabase();
    const { data: store, error } = await supabase
      .from('merchant_stores')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    throwIfError(error, 'merchant store');
    if (!store) return null;

    const { data: products } = await supabase
      .from('merchant_products')
      .select('id, name, price_display')
      .eq('store_user_id', userId)
      .eq('active', true);

    return {
      userId,
      storeName: store.store_name as string,
      description: store.description as string,
      address: store.address as string,
      latitude: store.latitude as number,
      longitude: store.longitude as number,
      products: (products ?? []).map((p) => ({
        id: p.id as string,
        name: p.name as string,
        price: p.price_display as string,
      })),
    };
  },

  async saveStore(store: MerchantStore): Promise<void> {
    const supabase = requireSupabase();
    const { error } = await supabase.from('merchant_stores').upsert({
      user_id: store.userId,
      store_name: store.storeName,
      description: store.description,
      address: store.address,
      latitude: store.latitude,
      longitude: store.longitude,
    });
    throwIfError(error, 'save store');

    if (store.products.length > 0) {
      await supabase.from('merchant_products').upsert(
        store.products.map((p) => ({
          id: p.id,
          store_user_id: store.userId,
          name: p.name,
          price_display: p.price,
          price_amount: 0,
          active: true,
        })),
      );
    }
  },
};
