'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { getMembership, isManagerRole, type Role } from '@/lib/team';
import { formatPhone, isPhoneAccount, isValidPin, normalizePhone, phoneToEmail, randomPin } from '@/lib/phone-login';

export type AddMemberResult =
  | { ok: true; fullName: string; phone: string; login: string; pin: string; role: Role }
  | { ok: false; error: string };

export type ResetPinResult = { pin?: string; error?: string } | null;

/** Vérifie que l'utilisateur connecté gère un restaurant. */
async function requireManager() {
  const me = await getMembership();
  if (!me || !isManagerRole(me.role)) throw new Error('Réservé aux gérants du restaurant.');
  return me;
}

/** Charge le membre visé et vérifie qu'il appartient au même restaurant. */
async function loadTarget(restaurantId: string, userId: string) {
  const { data } = await createAdminClient()
    .from('restaurant_members').select('role').eq('restaurant_id', restaurantId).eq('user_id', userId).maybeSingle();
  return (data as { role: Role } | null)?.role ?? null;
}

export async function addMemberAction(_prev: AddMemberResult | null, formData: FormData): Promise<AddMemberResult> {
  let me;
  try { me = await requireManager(); } catch (e) { return { ok: false, error: (e as Error).message }; }

  const get = (k: string) => String(formData.get(k) ?? '').trim();
  const fullName = get('full_name');
  const phone = normalizePhone(get('phone'));
  const role: Role = get('role') === 'manager' ? 'manager' : 'staff';
  const pin = get('pin') || randomPin();

  if (!fullName) return { ok: false, error: 'Indiquez le nom de la personne.' };
  if (phone.length < 11) return { ok: false, error: 'Numéro de téléphone incomplet.' };
  if (!isValidPin(pin)) return { ok: false, error: 'Le code PIN doit contenir exactement 6 chiffres.' };
  if (role === 'manager' && me.role !== 'owner') return { ok: false, error: 'Seul le gérant principal peut ajouter un autre gérant.' };

  const admin = createAdminClient();
  const { data: created, error } = await admin.auth.admin.createUser({
    email: phoneToEmail(phone), password: pin, email_confirm: true,
    user_metadata: { full_name: fullName, phone },
  });
  if (error || !created.user) {
    const msg = error?.message ?? '';
    return { ok: false, error: /already|registered|exists/i.test(msg) ? 'Ce numéro a déjà un compte KodaResto.' : msg || 'Création du compte impossible.' };
  }

  const { error: e2 } = await admin.from('restaurant_members')
    .insert({ restaurant_id: me.restaurantId, user_id: created.user.id, role });
  if (e2) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: e2.message };
  }

  revalidatePath('/dashboard/equipe');
  return { ok: true, fullName, phone, login: formatPhone(phone), pin, role };
}

export async function resetMemberPinAction(_prev: ResetPinResult, formData: FormData): Promise<ResetPinResult> {
  let me;
  try { me = await requireManager(); } catch (e) { return { error: (e as Error).message }; }

  const userId = String(formData.get('user_id'));
  const targetRole = await loadTarget(me.restaurantId, userId);
  if (!targetRole) return { error: 'Membre introuvable.' };
  const self = userId === me.user.id;
  if (!self && targetRole === 'owner') return { error: 'Le code du gérant principal est géré par Kodalink.' };
  if (!self && targetRole === 'manager' && me.role !== 'owner') return { error: 'Seul le gérant principal peut changer le code d’un gérant.' };

  const admin = createAdminClient();
  const { data: u } = await admin.auth.admin.getUserById(userId);
  if (!isPhoneAccount(u?.user?.email)) return { error: 'Ce compte se connecte par email : demandez un nouveau mot de passe à Kodalink.' };

  const pin = String(formData.get('pin') ?? '').trim() || randomPin();
  if (!isValidPin(pin)) return { error: 'Le code PIN doit contenir exactement 6 chiffres.' };
  const { error } = await admin.auth.admin.updateUserById(userId, { password: pin });
  if (error) return { error: error.message };
  return { pin };
}

export async function removeMemberAction(formData: FormData) {
  const me = await requireManager();
  const userId = String(formData.get('user_id'));
  if (userId === me.user.id) return;
  const targetRole = await loadTarget(me.restaurantId, userId);
  if (!targetRole || targetRole === 'owner') return;
  if (targetRole === 'manager' && me.role !== 'owner') return;

  const admin = createAdminClient();
  await admin.from('restaurant_members').delete().eq('restaurant_id', me.restaurantId).eq('user_id', userId);

  // Le compte est supprimé s'il n'a plus aucun restaurant et n'est pas super admin
  const [{ count }, { data: p }] = await Promise.all([
    admin.from('restaurant_members').select('user_id', { count: 'exact', head: true }).eq('user_id', userId),
    admin.from('profiles').select('is_platform_admin').eq('id', userId).maybeSingle(),
  ]);
  if (!count && !p?.is_platform_admin) await admin.auth.admin.deleteUser(userId);

  revalidatePath('/dashboard/equipe');
}
