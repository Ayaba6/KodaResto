'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from './guard';
import { formatPhone, isPhoneAccount, isValidPin, normalizePhone, phoneToEmail, randomPin } from '@/lib/phone-login';

export type CreateResult =
  | { ok: true; id: string; slug: string; kind: 'phone' | 'email'; login: string; secret: string; ownerName: string; phone: string; name: string }
  | { ok: false; error: string };

function randomPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let p = '';
  for (let i = 0; i < 10; i++) p += chars[Math.floor(Math.random() * chars.length)];
  return p;
}

export async function createRestaurantAction(_prev: CreateResult | null, formData: FormData): Promise<CreateResult> {
  await requireAdmin();
  const get = (k: string) => String(formData.get(k) ?? '').trim();
  const name = get('name');
  const city = get('city');
  const phone = get('phone');
  const ownerName = get('owner_name');
  const kind = get('login_kind') === 'email' ? 'email' : 'phone';
  // Téléphone + code PIN (par défaut) ou email + mot de passe
  const loginPhone = normalizePhone(get('login_phone') || phone);
  const email = kind === 'phone' ? phoneToEmail(loginPhone) : get('email').toLowerCase();
  const password = kind === 'phone' ? (get('pin') || randomPin()) : (get('password') || randomPassword());

  if (!name || !city || !phone || !ownerName) return { ok: false, error: 'Remplissez tous les champs obligatoires.' };
  if (kind === 'phone' && loginPhone.length < 8) return { ok: false, error: 'Numéro de connexion invalide.' };
  if (kind === 'phone' && !isValidPin(password)) return { ok: false, error: 'Le code PIN doit contenir exactement 6 chiffres.' };
  if (kind === 'email' && !email) return { ok: false, error: 'Indiquez l’email de connexion.' };
  if (kind === 'email' && password.length < 6) return { ok: false, error: 'Le mot de passe doit faire au moins 6 caractères.' };

  const admin = createAdminClient();

  // 1. Compte du gérant
  const { data: created, error: e1 } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: ownerName, phone },
  });
  if (e1 || !created.user) {
    const msg = e1?.message ?? '';
    return { ok: false, error: /already|registered|exists/i.test(msg) ? (kind === 'phone' ? 'Ce numéro a déjà un compte.' : 'Cet email a déjà un compte.') : msg || 'Création du compte impossible.' };
  }

  // 2. Restaurant rattaché à ce compte
  const { data, error: e2 } = await admin.rpc('admin_create_restaurant', {
    p_owner: created.user.id, p_name: name, p_city: city, p_phone: phone,
    p_cuisine: get('cuisine'), p_address: get('address'),
    p_status: get('status') || 'active', p_plan: get('plan') || 'essai',
  });
  if (e2) {
    await admin.auth.admin.deleteUser(created.user.id); // on annule pour ne pas laisser un compte orphelin
    return { ok: false, error: e2.message };
  }

  revalidatePath('/admin');
  const r = data as { id: string; slug: string };
  return { ok: true, id: r.id, slug: r.slug, kind, login: kind === 'phone' ? formatPhone(loginPhone) : email, secret: password, ownerName, phone, name };
}

export async function updateRestaurantAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('id'));
  const num = (k: string) => parseInt(String(formData.get(k) ?? '0'), 10) || 0;
  const txt = (k: string) => String(formData.get(k) ?? '').trim() || null;
  await supabase.from('restaurants').update({
    name: txt('name'), city: txt('city'), phone: txt('phone'), whatsapp: txt('whatsapp'),
    cuisine: txt('cuisine'), address: txt('address'),
    status: txt('status'), plan: txt('plan'),
    delivery_fee: num('delivery_fee'), min_order: num('min_order'),
  }).eq('id', id);
  revalidatePath('/admin');
  revalidatePath(`/admin/r/${id}`);
}

export async function setStatusAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from('restaurants')
    .update({ status: String(formData.get('status')), plan: String(formData.get('plan') || 'essai') })
    .eq('id', String(formData.get('id')));
  revalidatePath('/admin');
}

export async function resetPasswordAction(_prev: { password?: string; error?: string } | null, formData: FormData) {
  await requireAdmin();
  const ownerId = String(formData.get('owner_id'));
  const { data: u } = await createAdminClient().auth.admin.getUserById(ownerId);
  const phone = isPhoneAccount(u?.user?.email);
  const typed = String(formData.get('password') ?? '').trim();
  const password = typed || (phone ? randomPin() : randomPassword());
  if (phone && !isValidPin(password)) return { error: 'Le code PIN doit contenir exactement 6 chiffres.' };
  if (!phone && password.length < 6) return { error: 'Au moins 6 caractères.' };
  const { error } = await createAdminClient().auth.admin.updateUserById(ownerId, { password });
  if (error) return { error: error.message };
  return { password };
}

export async function deleteRestaurantAction(formData: FormData) {
  const { user } = await requireAdmin();
  const id = String(formData.get('id'));
  const ownerId = String(formData.get('owner_id'));
  const admin = createAdminClient();
  await admin.from('restaurants').delete().eq('id', id);
  // on ne supprime jamais son propre compte ni celui d'un autre super admin
  const { data: p } = await admin.from('profiles').select('is_platform_admin').eq('id', ownerId).maybeSingle();
  if (formData.get('delete_owner') === 'on' && ownerId !== user.id && !p?.is_platform_admin) {
    await admin.auth.admin.deleteUser(ownerId);
  }
  revalidatePath('/admin');
  redirect('/admin');
}
