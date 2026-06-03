import { create } from 'zustand';
import { STORAGE_KEYS } from '@/constants';
import { Transaction } from '@/types';
import { storageService } from '@/services/storageService';

const DEFAULT_BALANCE = 0;

interface WalletState {
  balance: number;
  transactions: Transaction[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  debit: (amount: number, title: string, category?: string) => boolean;
  credit: (amount: number, title: string, category?: string) => Promise<void>;
}

export const useWalletStore = create<WalletState>((set, get) => ({
  balance: 0,
  transactions: [],
  hydrated: false,

  hydrate: async () => {
    const [balance, transactions] = await Promise.all([
      storageService.getItem<number>(STORAGE_KEYS.WALLET_BALANCE),
      storageService.getItem<Transaction[]>(STORAGE_KEYS.WALLET_TRANSACTIONS),
    ]);
    set({
      balance: balance ?? DEFAULT_BALANCE,
      transactions: transactions ?? [],
      hydrated: true,
    });
  },

  debit: (amount, title, category = 'Marketplace') => {
    const { balance } = get();
    if (amount <= 0 || amount > balance) return false;
    const tx: Transaction = {
      id: `tx-${Date.now()}`,
      title,
      category,
      amount,
      date: 'Hoy',
      type: 'debit',
    };
    const nextBalance = balance - amount;
    const nextTx = [tx, ...get().transactions];
    set({ balance: nextBalance, transactions: nextTx });
    void storageService.setItem(STORAGE_KEYS.WALLET_BALANCE, nextBalance);
    void storageService.setItem(STORAGE_KEYS.WALLET_TRANSACTIONS, nextTx);
    return true;
  },

  credit: async (amount, title, category = 'Recarga') => {
    const tx: Transaction = {
      id: `tx-${Date.now()}`,
      title,
      category,
      amount,
      date: 'Hoy',
      type: 'credit',
    };
    const nextBalance = get().balance + amount;
    const nextTx = [tx, ...get().transactions];
    set({ balance: nextBalance, transactions: nextTx });
    await storageService.setItem(STORAGE_KEYS.WALLET_BALANCE, nextBalance);
    await storageService.setItem(STORAGE_KEYS.WALLET_TRANSACTIONS, nextTx);
  },
}));
