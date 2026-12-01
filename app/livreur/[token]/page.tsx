'use client';

import { useCallback, useEffect, useState } from 'react';
import { Banknote, Bike, CheckCircle2, Loader2, MapPin, Navigation, PackageCheck, Phone, StickyNote } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Logo } from '@/components/ui';
import InstallButton from '@/components/InstallButton';
import { rememberAppHome } from '@/components/PwaRegister';
import { errMsg, fcfa, mapsLink } from '@/lib/utils';
import type { OrderStatus } from '@/lib/types';

type DOrder = {
  id: string; order_number: number; status: OrderStatus; customer_name: string; customer_phone: string;
  delivery_address: string | null; note: string | null; total: number; payment_status: 'en_attente' | 'paye';
  created_at: string; items: { name: string; quantity: number }[] | null;
  delivery_lat: number | null; delivery_lng: number | null; delivery_accuracy: number | null;
};
type DData = { driver: { full_name: string }; restaurant: { name: string; address: string | null; phone: string | null }; orders: DOrder[] };

export default function EspaceLivreur({ params }: { params: { token: string } }) {
  const [data, setData] = useState<DData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await createClient().rpc('driver_get_orders', { p_token: params.token });
    setData((data as DData) ?? null);
    setLoading(false);
  }, [params.token]);

  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);
  useEffect(() => { rememberAppHome(`/livreur/${params.token}`); }, [params.token]);

  async function update(o: DOrder, status: 'en_livraison' | 'livree') {
    if (status === 'livree' && !confirm(`Confirmer la livraison et l’encaissement de ${fcfa(o.total)} ?`)) return;
    setBusy(o.id);
    const { error } = await createClient().rpc('driver_update_order', { p_token: params.token, p_order_id: o.id, p_status: status, p_paid: status === 'livree' });
    setBusy(null);
    if (error) alert(errMsg(error));
    load();
  }

  if (loading) return <div className="flex justify-center p-16"><Loader2 className="h-6 w-6 animate-spin text-ink-300" /></div>;
  if (!data) return <div className="mx-auto max-w-sm p-16 text-center"><p className="font-medium">Lien livreur invalide</p><p className="mt-1 text-sm text-ink-500">Demandez un nouveau lien au restaurant.</p></div>;

  const active = data.orders.filter((o) => o.status !== 'livree');
  const done = data.orders.filter((o) => o.status === 'livree');
  const cash = done.filter((o) => o.payment_status === 'paye').reduce((s, o) => s + o.total, 0);

  return (
    <div className="min-h-screen bg-canvas">
      <header className="pagne bg-ink-900 px-4 pb-6 pt-4 text-white">
        <div className="mx-auto max-w-lg">
          <div className="flex items-center justify-between gap-3"><Logo dark /><InstallButton className="btn btn-sm bg-white/10 text-white hover:bg-white/20" label="Installer" /></div>
          <p className="mt-5 text-sm text-ink-300">{data.restaurant.name}</p>
          <h1 className="text-2xl font-semibold text-white">Bonjour {data.driver.full_name}</h1>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-md bg-white/10 p-3"><p className="text-xs text-ink-300">À livrer</p><p className="num text-xl font-semibold">{active.length}</p></div>
            <div className="rounded-md bg-white/10 p-3"><p className="text-xs text-ink-300">Encaissé aujourd’hui</p><p className="num text-xl font-semibold">{fcfa(cash)}</p></div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg space-y-3 px-4 py-5">
        {active.length === 0 && (
          <div className="card px-6 py-10 text-center">
            <Bike className="mx-auto h-6 w-6 text-ink-300" />
            <p className="mt-3 font-medium">Aucune livraison en attente</p>
            <p className="mt-1 text-sm text-ink-500">Les nouvelles courses apparaissent ici automatiquement.</p>
          </div>
        )}

        {active.map((o) => (
          <article key={o.id} className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
              <h2 className="num font-semibold">Commande n° {o.order_number}</h2>
              <span className={o.status === 'prete' ? 'badge-accent' : 'badge-neutral'}>{o.status === 'prete' ? 'À récupérer' : 'En route'}</span>
            </div>
            <div className="space-y-3 px-4 py-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">{o.customer_name}</span>
                <a href={`tel:${o.customer_phone}`} className="btn-outline btn-sm"><Phone className="h-3.5 w-3.5" />{o.customer_phone}</a>
              </div>
              <p className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                <span>{o.delivery_address || 'Pas d’adresse écrite'}{o.delivery_lat != null && <span className="badge-ok ml-2">Position GPS ± {o.delivery_accuracy ?? '?'} m</span>}</span>
              </p>
              {o.note && <p className="flex gap-2 text-ink-600"><StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />{o.note}</p>}
              <p className="text-ink-500">{(o.items ?? []).map((i) => `${i.quantity}× ${i.name}`).join(', ')}</p>
              <p className="flex items-center gap-2 rounded-md bg-ink-50 px-3 py-2 font-semibold">
                <Banknote className="h-4 w-4 text-ink-500" />
                {o.payment_status === 'paye' ? 'Déjà réglé' : <>À encaisser : <span className="num">{fcfa(o.total)}</span></>}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 border-t border-ink-100 p-3">
              <a className="btn-outline" target="_blank" href={mapsLink(o.delivery_lat, o.delivery_lng, o.delivery_address)}><Navigation className="h-4 w-4" />{o.delivery_lat != null ? 'Itinéraire GPS' : 'Itinéraire'}</a>
              {o.status === 'prete'
                ? <button disabled={busy === o.id} onClick={() => update(o, 'en_livraison')} className="btn-dark"><PackageCheck className="h-4 w-4" />Récupérée</button>
                : <button disabled={busy === o.id} onClick={() => update(o, 'livree')} className="btn-success"><CheckCircle2 className="h-4 w-4" />Livrée</button>}
            </div>
          </article>
        ))}

        {done.length > 0 && (
          <section className="card">
            <h3 className="border-b border-ink-100 px-4 py-3 text-sm font-semibold">Livrées aujourd’hui</h3>
            <ul className="divide-y divide-ink-100 text-sm">
              {done.map((o) => <li key={o.id} className="flex justify-between px-4 py-2.5"><span className="num">n° {o.order_number}, {o.customer_name}</span><span className="num">{fcfa(o.total)}</span></li>)}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
