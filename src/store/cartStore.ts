import { create } from 'zustand';
import { STORAGE_KEYS } from '@/constants';
import { MarketplaceProduct } from '@/data/modulesData';
import { storageService } from '@/services/storageService';

export interface CartLine {
  productId: string;
  quantity: number;
}

interface CartState {
  lines: CartLine[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  addProduct: (productId: string) => void;
  removeProduct: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
  count: () => number;
  totalForProducts: (products: MarketplaceProduct[]) => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  lines: [],
  hydrated: false,

  hydrate: async () => {
    const lines = (await storageService.getItem<CartLine[]>(STORAGE_KEYS.CART_ITEMS)) ?? [];
    set({ lines, hydrated: true });
  },

  addProduct: (productId) => {
    const lines = get().lines;
    const existing = lines.find((l) => l.productId === productId);
    const next = existing
      ? lines.map((l) => (l.productId === productId ? { ...l, quantity: l.quantity + 1 } : l))
      : [...lines, { productId, quantity: 1 }];
    set({ lines: next });
    void storageService.setItem(STORAGE_KEYS.CART_ITEMS, next);
  },

  removeProduct: (productId) => {
    const next = get().lines.filter((l) => l.productId !== productId);
    set({ lines: next });
    void storageService.setItem(STORAGE_KEYS.CART_ITEMS, next);
  },

  setQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeProduct(productId);
      return;
    }
    const next = get().lines.map((l) => (l.productId === productId ? { ...l, quantity } : l));
    set({ lines: next });
    void storageService.setItem(STORAGE_KEYS.CART_ITEMS, next);
  },

  clear: () => {
    set({ lines: [] });
    void storageService.setItem(STORAGE_KEYS.CART_ITEMS, []);
  },

  count: () => get().lines.reduce((sum, l) => sum + l.quantity, 0),

  totalForProducts: (products) => {
    const map = new Map(products.map((p) => [p.id, p.priceAmount ?? 0]));
    return get().lines.reduce((sum, line) => sum + (map.get(line.productId) ?? 0) * line.quantity, 0);
  },
}));
