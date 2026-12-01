'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bike, Check, Copy, MessageCircle, Power, Trash2, UserPlus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useRestaurant } from '@/components/RestaurantContext';
import { EmptyState, PageHeader } from '@/components/ui';
import { errMsg, siteUrl, waLink } from '@/lib/utils';
import type { Driver } from '@/lib/types';

const AVATAR = ['bg-piment-600 text-white', 'bg-mangue-400 text-ink-900', 'bg-ok-600 text-white', 'bg-ink-900 text-mangue-400'];

export default function Livreurs() {
  const { restaurant } = useRestaurant();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [f, setF] = useState({ full_name: '', phone: '' });
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await createClient().from('drivers').select('*').eq('restaurant_id', restaurant.id).order('created_at');
    setDrivers((data ?? []) as Driver[]);
  }, [restaurant.id]);
  useEffect(() => { load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await createClient().from('drivers').insert({ restaurant_id: restaurant.id, ...f });
    if (error) { alert(errMsg(error)); return; }
    setF({ full_name: '', phone: '' }); load();
  }
  async function toggle(d: Driver) { await createClient().from('drivers').update({ is_active: !d.is_active }).eq('id', d.id); load(); }
  async function remove(d: Driver) { if (!confirm(`Supprimer ${d.full_name} ? Son lien ne fonctionnera plus.`)) return; await createClient().from('drivers').delete().eq('id', d.id); load(); }
  const link = (d: Driver) => `${siteUrl()}/livreur/${d.access_token}`;
  function copy(d: Driver) { navigator.clipboard.writeText(link(d)).then(() => { setCopied(d.id); setTimeout(() => setCopied(null), 2000); }); }

  return (
    <>
      <PageHeader title="Livreurs" description="Chaque livreur reçoit un lien personnel, sans mot de passe, pour voir ses courses et confirmer les livraisons." />

      <form onSubmit={add} className="card-pad mb-6 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div><label className="label" htmlFor="d-name">Nom</label><input id="d-name" required className="input" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></div>
        <div><label className="label" htmlFor="d-phone">Téléphone</label><input id="d-phone" required type="tel" className="input" placeholder="70 00 00 00" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
        <button className="btn-primary"><UserPlus className="h-4 w-4" />Ajouter</button>
      </form>

      {drivers.length === 0 ? (
        <EmptyState icon={Bike} title="Aucun livreur enregistré" text="Ajoutez vos livreurs pour pouvoir leur confier les commandes en livraison." />
      ) : (
        <div className="card divide-y divide-ink-100">
          {drivers.map((d, idx) => (
            <div key={d.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
              <span className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold ${d.is_active ? AVATAR[idx % AVATAR.length] : 'bg-ink-100 text-ink-400'}`}>
                {d.full_name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{d.full_name} {!d.is_active && <span className="badge-neutral ml-1">Désactivé</span>}</p>
                <p className="num text-sm text-ink-500">{d.phone}</p>
              </div>
              <div className="flex flex-wrap gap-1">
                <a target="_blank" className="btn-success btn-sm" href={waLink(d.phone, `Bonjour ${d.full_name}, voici ton lien livreur pour ${restaurant.name} : ${link(d)}`)}><MessageCircle className="h-3.5 w-3.5" />Envoyer le lien</a>
                <button onClick={() => copy(d)} className="btn-outline btn-sm">{copied === d.id ? <><Check className="h-3.5 w-3.5" />Copié</> : <><Copy className="h-3.5 w-3.5" />Copier</>}</button>
                <button onClick={() => toggle(d)} className="icon-btn" aria-label={d.is_active ? 'Désactiver' : 'Réactiver'} title={d.is_active ? 'Désactiver' : 'Réactiver'}><Power className="h-4 w-4" /></button>
                <button onClick={() => remove(d)} className="icon-btn hover:text-red-700" aria-label="Supprimer"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
