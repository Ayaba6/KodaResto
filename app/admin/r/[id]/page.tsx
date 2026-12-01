import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BookOpen, ExternalLink, Receipt, Trash2, UserRound, Wallet } from 'lucide-react';
import { checkAdmin } from '../../guard';
import { deleteRestaurantAction, updateRestaurantAction } from '../../actions';
import { createAdminClient } from '@/lib/supabase/admin';
import ResetPasswordForm from '@/components/ResetPasswordForm';
import { PageHeader, StatCard } from '@/components/ui';
import { STATUS_BADGE, STATUS_LABEL } from '@/lib/admin-labels';
import { fcfa } from '@/lib/utils';
import { isPhoneAccount, loginLabel } from '@/lib/phone-login';
import type { Restaurant } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function GererRestaurant({ params }: { params: { id: string } }) {
  const { supabase, isAdmin } = await checkAdmin();
  if (!isAdmin) return null;
  const { data } = await supabase.from('restaurants').select('*').eq('id', params.id).maybeSingle();
  if (!data) notFound();
  const r = data as Restaurant;

  const [{ data: ownerData }, { count: items }, { data: orders }] = await Promise.all([
    createAdminClient().auth.admin.getUserById(r.owner_id),
    supabase.from('menu_items').select('id', { count: 'exact', head: true }).eq('restaurant_id', r.id),
    supabase.from('orders').select('total, status').eq('restaurant_id', r.id),
  ]);
  const owner = ownerData?.user;
  const ownerName = String(owner?.user_metadata?.full_name ?? '');
  const valid = (orders ?? []).filter((o: { status: string }) => o.status !== 'annulee') as { total: number }[];

  return (
    <>
      <Link href="/admin" className="btn-ghost btn-sm mb-3 -ml-3"><ArrowLeft className="h-4 w-4" />Restaurants</Link>
      <PageHeader
        title={r.name}
        description={<span className="inline-flex items-center gap-2"><span className={STATUS_BADGE[r.status]}>{STATUS_LABEL[r.status]}</span><span>{r.city}</span></span>}
        actions={<a href={`/r/${r.slug}`} target="_blank" className="btn-outline"><ExternalLink className="h-4 w-4" />Page publique</a>} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard tone="mangue" icon={BookOpen} label="Plats à la carte" value={String(items ?? 0)} />
        <StatCard tone="piment" icon={Receipt} label="Commandes au total" value={String(valid.length)} />
        <div className="col-span-2 sm:col-span-1"><StatCard tone="solid" icon={Wallet} label="Volume au total" value={fcfa(valid.reduce((s, o) => s + o.total, 0))} /></div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <form action={updateRestaurantAction} className="card">
          <div className="border-b border-ink-100 px-5 py-4"><h2 className="section-title">Informations et abonnement</h2></div>
          <input type="hidden" name="id" value={r.id} />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label" htmlFor="name">Nom</label><input id="name" name="name" required defaultValue={r.name} className="input" /></div>
            <div><label className="label" htmlFor="city">Ville</label><input id="city" name="city" required defaultValue={r.city} className="input" /></div>
            <div><label className="label" htmlFor="address">Quartier et repère</label><input id="address" name="address" defaultValue={r.address ?? ''} className="input" /></div>
            <div><label className="label" htmlFor="phone">Téléphone</label><input id="phone" name="phone" defaultValue={r.phone ?? ''} className="input" /></div>
            <div><label className="label" htmlFor="whatsapp">WhatsApp</label><input id="whatsapp" name="whatsapp" defaultValue={r.whatsapp ?? ''} className="input" /></div>
            <div><label className="label" htmlFor="cuisine">Cuisine</label><input id="cuisine" name="cuisine" defaultValue={r.cuisine ?? ''} className="input" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="fee">Livraison</label><input id="fee" name="delivery_fee" type="number" min={0} defaultValue={r.delivery_fee} className="input num" /></div>
              <div><label className="label" htmlFor="min">Minimum</label><input id="min" name="min_order" type="number" min={0} defaultValue={r.min_order} className="input num" /></div>
            </div>
            <div><label className="label" htmlFor="status">Statut</label>
              <select id="status" name="status" defaultValue={r.status} className="input">
                <option value="active">Actif</option><option value="pending">En attente</option><option value="suspended">Suspendu</option>
              </select></div>
            <div><label className="label" htmlFor="plan">Formule</label>
              <select id="plan" name="plan" defaultValue={r.plan} className="input">
                <option value="essai">Essai</option><option value="mensuel">Mensuel</option><option value="annuel">Annuel</option>
              </select></div>
          </div>
          <div className="flex justify-end border-t border-ink-100 px-5 py-4"><button className="btn-primary">Enregistrer</button></div>
        </form>

        <div className="space-y-6">
          <section className="card">
            <div className="flex items-center gap-2 border-b border-ink-100 px-5 py-4"><UserRound className="h-4 w-4 text-ink-400" /><h2 className="section-title">Gérant</h2></div>
            <div className="space-y-4 p-5">
              <div className="text-sm">
                <p className="font-medium">{ownerName || 'Nom non renseigné'}</p>
                <p className="num text-ink-500">{owner ? `${isPhoneAccount(owner.email) ? 'Téléphone' : 'Email'} : ${loginLabel(owner.email)}` : 'Compte introuvable'}</p>
                <p className={`mt-1 text-xs ${owner?.last_sign_in_at ? 'text-ink-400' : 'text-warn-700'}`}>
                  {owner?.last_sign_in_at ? `Dernière connexion le ${new Date(owner.last_sign_in_at).toLocaleString('fr-FR')}` : 'Ne s’est encore jamais connecté'}
                </p>
              </div>
              {owner && (
                <div>
                  <p className="label">{isPhoneAccount(owner.email) ? 'Nouveau code PIN' : 'Nouveau mot de passe'}</p>
                  <ResetPasswordForm ownerId={owner.id} email={owner.email ?? ''} ownerName={ownerName} phone={r.whatsapp || r.phone || ''} name={r.name} />
                </div>
              )}
            </div>
          </section>

          <form action={deleteRestaurantAction} className="card border-red-200">
            <div className="border-b border-red-100 px-5 py-4"><h2 className="section-title text-red-800">Supprimer le restaurant</h2></div>
            <div className="space-y-3 p-5 text-sm">
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="owner_id" value={r.owner_id} />
              <p className="text-ink-600">La carte, les menus et l’historique des commandes seront effacés définitivement.</p>
              <label className="flex items-center gap-2"><input type="checkbox" name="delete_owner" defaultChecked className="accent-red-700" />Supprimer aussi le compte du gérant</label>
              <label className="flex items-center gap-2"><input type="checkbox" required className="accent-red-700" />Je confirme la suppression</label>
              <button className="btn-danger"><Trash2 className="h-4 w-4" />Supprimer définitivement</button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
