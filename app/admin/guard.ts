import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

/** Vérifie que l'utilisateur connecté est super admin. */
export async function checkAdmin() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/connexion?next=/admin');
  // Fonction SQL security definer : ne dépend pas des règles RLS de la table profiles
  const { data, error } = await supabase.rpc('is_platform_admin');
  if (error) console.error('[admin] is_platform_admin :', error.message);
  return { supabase, user, isAdmin: data === true, debug: { data, error: error?.message ?? null } };
}

/** Pour les pages et actions admin : bloque si l'utilisateur n'est pas super admin (sans redirection en boucle). */
export async function requireAdmin() {
  const res = await checkAdmin();
  if (!res.isAdmin) throw new Error('Accès réservé au super admin');
  return res;
}
