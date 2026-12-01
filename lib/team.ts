import { createClient } from '@/lib/supabase/server';

export type Role = 'owner' | 'manager' | 'staff';

export const ROLE_LABEL: Record<Role, string> = {
  owner: 'Gérant principal',
  manager: 'Gérant',
  staff: 'Employé',
};

export const ROLE_HINT: Record<Role, string> = {
  owner: 'Accès complet. Compte créé par Kodalink.',
  manager: 'Accès complet : carte, menu du jour, livreurs, paramètres et équipe.',
  staff: 'Commandes uniquement : accepter, préparer, confier aux livreurs.',
};

export const isManagerRole = (role?: string | null) => role === 'owner' || role === 'manager';

/** Restaurant et rôle de l'utilisateur connecté (côté serveur). */
export async function getMembership() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from('restaurant_members')
    .select('restaurant_id, role, restaurants(name, slug)')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const m = data as unknown as { restaurant_id: string; role: Role; restaurants: { name: string; slug: string } | null };
  return {
    user,
    restaurantId: m.restaurant_id,
    role: m.role,
    restaurantName: m.restaurants?.name ?? '',
    slug: m.restaurants?.slug ?? '',
  };
}
