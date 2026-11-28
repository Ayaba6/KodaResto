import { createClient as createSupabaseClient } from '@supabase/supabase-js';

/**
 * Client Supabase avec la clé service_role : contourne la sécurité RLS.
 * À n'utiliser QUE côté serveur (server actions), jamais dans un composant 'use client'.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY manquante dans .env.local');
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
