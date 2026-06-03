import { Transaction } from '@/types';
import { requireSupabase, newId, throwIfError } from '@/lib/supabaseHelpers';

export const walletSupabase = {
  async ensureWallet(userId: string): Promise<void> {
    const supabase = requireSupabase();
    await supabase.from('wallets').upsert({ user_id: userId, balance: 0, currency: 'COP' });
  },

  async getBalance(userId: string): Promise<number> {
    await walletSupabase.ensureWallet(userId);
    const supabase = requireSupabase();
    const { data, error } = await supabase.from('wallets').select('balance').eq('user_id', userId).single();
    throwIfError(error, 'wallet');
    return Number(data?.balance ?? 0);
  },

  async getTransactions(userId: string): Promise<Transaction[]> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('wallet_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('occurred_at', { ascending: false });
    throwIfError(error, 'transactions');
    return (data ?? []).map((t) => ({
      id: t.id as string,
      title: t.title as string,
      category: t.category as string,
      amount: Number(t.amount),
      date: new Date(t.occurred_at as string).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }),
      type: t.type as 'credit' | 'debit',
    }));
  },

  async setBalance(userId: string, balance: number): Promise<void> {
    const supabase = requireSupabase();
    await supabase.from('wallets').upsert({ user_id: userId, balance, currency: 'COP' });
  },

  async addTransaction(userId: string, tx: Transaction, newBalance: number): Promise<void> {
    const supabase = requireSupabase();
    await supabase.from('wallet_transactions').insert({
      id: tx.id,
      user_id: userId,
      title: tx.title,
      category: tx.category,
      amount: tx.amount,
      type: tx.type,
      occurred_at: new Date().toISOString(),
    });
    await walletSupabase.setBalance(userId, newBalance);
  },
};
