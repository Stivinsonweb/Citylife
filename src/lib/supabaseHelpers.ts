import { getSupabase } from '@/lib/supabase';
import { isSupabaseConfigured } from '@/config/env';
import { formatColombianPostTimestamp } from '@/utils/colombianTime';

export function supabaseEnabled(): boolean {
  return isSupabaseConfigured();
}

export function requireSupabase() {
  const client = getSupabase();
  if (!client) throw new Error('Supabase no configurado');
  return client;
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function getAuthUserId(): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

export function throwIfError(error: { message: string } | null, context: string): void {
  if (error) throw new Error(`${context}: ${error.message}`);
}

export function formatDbTimestamp(iso: string): string {
  try {
    return formatColombianPostTimestamp(new Date(iso));
  } catch {
    return iso;
  }
}
