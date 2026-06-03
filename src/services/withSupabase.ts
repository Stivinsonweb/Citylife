import { supabaseEnabled } from '@/lib/supabaseHelpers';

/**
 * Usa Supabase si está configurado; si falla la red/API, cae al almacenamiento local.
 */
export async function withSupabase<T>(
  local: () => Promise<T>,
  remote: () => Promise<T>,
): Promise<T> {
  if (!supabaseEnabled()) return local();
  try {
    return await remote();
  } catch (error) {
    console.warn('[CityLife] Supabase error, usando datos locales:', error);
    return local();
  }
}

/** Escrituras (publicar, etc.): con Supabase activo no rellena localStorage si falla la API. */
export async function withSupabaseWrite<T>(
  local: () => Promise<T>,
  remote: () => Promise<T>,
): Promise<T> {
  if (!supabaseEnabled()) return local();
  try {
    return await remote();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error de Supabase';
    throw new Error(
      message.includes('Bucket') || message.includes('post-images')
        ? 'No se pudo guardar en Supabase. Ejecuta database/supabase-storage-posts.sql en el SQL Editor.'
        : message.includes('row-level security') || message.includes('RLS')
          ? 'Sin permiso en Supabase (RLS). Revisa database/supabase-rls.sql y tu sesión.'
          : message.includes('does not exist') || message.includes('PGRST')
            ? 'Faltan tablas en Supabase. Ejecuta database/schema.postgresql.sql.'
            : `No se pudo publicar: ${message}`,
    );
  }
}
