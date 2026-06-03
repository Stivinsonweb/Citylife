import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ENV, isSupabaseConfigured } from '@/config/env';

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!client) {
    client = createClient(ENV.supabaseUrl, ENV.supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}

export async function checkSupabaseConnection(): Promise<{ ok: boolean; message: string }> {
  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false, message: 'Supabase no configurado en .env' };
  }
  try {
    const { error } = await supabase.from('users').select('id').limit(1);
    if (error) {
      if (error.code === 'PGRST205' || error.message.includes('does not exist')) {
        return {
          ok: false,
          message: 'Conectado a Supabase, pero faltan tablas. Ejecuta database/schema.postgresql.sql en SQL Editor.',
        };
      }
      return { ok: false, message: error.message };
    }
    return { ok: true, message: 'Conectado a Supabase' };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'Error de red' };
  }
}
