'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, BellOff, Bike, Clock, MapPin, MessageCircle, Navigation, Phone, Send, ShoppingBag, StickyNote, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useRestaurant } from '@/components/RestaurantContext';
import { PageHeader } from '@/components/ui';
import { errMsg, fcfa, mapsLink, nextStatus, siteUrl, STATUS_COLORS, STATUS_LABELS, waLink } from '@/lib/utils';
import type { Driver, Order, OrderStatus } from '@/lib/types';

type Col = { key: string; title: string; statuses: OrderStatus[]; bg: string; dot: string; count: string; edge: string };
const COLUMNS: Col[] = [
  { key: 'new', title: 'Reçues', statuses: ['nouvelle'], bg: 'bg-piment-50', dot: 'bg-piment-600', count: 'bg-piment-600 text-white ring-piment-600', edge: 'border-l-piment-600' },
  { key: 'kitchen', title: 'En cuisine', statuses: ['acceptee', 'en_preparation'], bg: 'bg-mangue-50', dot: 'bg-mangue-500', count: 'bg-mangue-400 text-ink-900 ring-mangue-400', edge: 'border-l-mangue-500' },
  { key: 'ready', title: 'Prêtes', statuses: ['prete'], bg: 'bg-ok-50', dot: 'bg-ok-600', count: 'bg-ok-600 text-white ring-ok-600', edge: 'border-l-ok-600' },
  { key: 'road', title: 'En livraison', statuses: ['en_livraison'], bg: 'bg-ink-50', dot: 'bg-ink-900', count: 'bg-ink-900 text-white ring-ink-900', edge: 'border-l-ink-900' },
];

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  acceptee: 'Accepter',
  en_preparation: 'Lancer la préparation',
  prete: 'Marquer prête',
  en_livraison: 'Confier au livreur',
  livree: 'Marquer livrée',
};

export default function Commandes() {
  const { restaurant } = useRestaurant();
  const [orders, setOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [view, setView] = useState<'board' | 'history'>('board');
  const [sound, setSound] = useState(true);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const known = useRef<Set<string> | null>(null);
  const soundRef = useRef(sound);
  soundRef.current = sound;

  const load = useCallback(async () => {
    const since = new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString();
    const { data } = await createClient().from('orders').select('*, order_items(*)')
      .eq('restaurant_id', restaurant.id).gte('created_at', since).order('created_at', { ascending: true });
    const list = (data ?? []) as Order[];
    if (known.current) {
      const added = list.filter((o) => !known.current!.has(o.id)).map((o) => o.id);
      if (added.length) { setFresh(new Set(added)); if (soundRef.current) beep(); }
    }
    known.current = new Set(list.map((o) => o.id));
    setOrders(list);
  }, [restaurant.id]);

  useEffect(() => {
    const supabase = createClient();
    load();
    supabase.from('drivers').select('*').eq('restaurant_id', restaurant.id).eq('is_active', true).order('full_name')
      .then(({ data }) => setDrivers((data ?? []) as Driver[]));
    const channel = supabase.channel(`orders-${restaurant.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${restaurant.id}` }, () => load())
      .subscribe();
    const t = setInterval(load, 30000);
    return () => { supabase.removeChannel(channel); clearInterval(t); };
  }, [restaurant.id, load]);

  async function patch(o: Order, values: Partial<Order>) {
    setOrders((list) => list.map((x) => (x.id === o.id ? { ...x, ...values } : x)));
    const { error } = await createClient().from('orders').update(values).eq('id', o.id);
    if (error) alert(errMsg(error));
    load();
  }

  /** Message WhatsApp pour le livreur : tout ce qu'il lui faut pour la course. */
  function driverMessage(o: Order, d: Driver) {
    const plats = (o.order_items ?? []).map((i) => `${i.quantity}× ${i.name}`).join(', ');
    const details = [
      `*Commande n° ${o.order_number}*`,
      `Client : ${o.customer_name}, ${o.customer_phone}`,
      o.delivery_address && `Adresse : ${o.delivery_address}`,
      o.delivery_lat != null && `Itinéraire GPS : ${mapsLink(o.delivery_lat, o.delivery_lng)}`,
      plats && `Plats : ${plats}`,
      o.note && `Note : ${o.note}`,
      o.payment_status === 'paye' ? 'Paiement : déjà réglé' : `*À encaisser : ${fcfa(o.total)}*`,
    ].filter(Boolean);
    return [
      `Bonjour ${d.full_name}, nouvelle livraison pour ${restaurant.name}.`,
      '',
      ...details,
      '',
      `Ton espace livreur (pour valider la livraison) : ${siteUrl()}/livreur/${d.access_token}`,
    ].join('\n');
  }

  /** Ouvre WhatsApp avec le message pré-rempli pour le livreur choisi. */
  function notifyDriver(o: Order, d: Driver) {
    window.open(waLink(d.phone, driverMessage(o, d)), '_blank', 'noopener');
  }

  /** Choix du livreur : on enregistre, et WhatsApp s'ouvre aussitôt avec le message pour lui. */
  function assignDriver(o: Order, driverId: string) {
    const d = drivers.find((x) => x.id === driverId);
    if (d) notifyDriver(o, d); // ouvert tout de suite : le navigateur l'autorise car c'est un geste de l'utilisateur
    patch(o, { driver_id: driverId || null });
  }

  const active = orders.filter((o) => !['livree', 'annulee'].includes(o.status));
  const history = orders.filter((o) => ['livree', 'annulee'].includes(o.status)).reverse();

  function card(o: Order) {
    const col = COLUMNS.find((c) => c.statuses.includes(o.status));
    const next = nextStatus(o.status, o.order_type);
    const time = new Date(o.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const waitMin = Math.round((Date.now() - new Date(o.created_at).getTime()) / 60000);
    const needsDriver = o.order_type === 'delivery' && o.status === 'prete' && !o.driver_id;
    return (
      <article key={o.id} className={`rounded-lg border border-l-4 border-ink-100 bg-white shadow-sm ${col?.edge ?? ''} ${fresh.has(o.id) ? 'arrive' : ''}`}>
        <header className="flex items-start justify-between gap-2 px-4 pt-4">
          <div className="min-w-0">
            <p className="num font-semibold">n° {o.order_number}</p>
            <p className="truncate text-sm text-ink-600">{o.customer_name}</p>
          </div>
          <div className="text-right">
            <p className="num inline-flex items-center gap-1 text-xs text-ink-500"><Clock className="h-3 w-3" />{time}</p>
            {waitMin < 600 && <p className={`num text-xs ${waitMin > 30 ? 'text-warn-700' : 'text-ink-400'}`}>il y a {waitMin} min</p>}
          </div>
        </header>
        <div className="space-y-2 px-4 py-3 text-sm">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-600">
            {o.order_type === 'delivery' ? <><Bike className="h-3.5 w-3.5" />Livraison</> : <><ShoppingBag className="h-3.5 w-3.5" />À emporter</>}
          </p>
          <ul className="space-y-0.5">{(o.order_items ?? []).map((i, k) => <li key={k}><span className="num font-medium">{i.quantity}×</span> {i.name}</li>)}</ul>
          {o.note && <p className="flex gap-1.5 rounded bg-warn-50 px-2 py-1.5 text-warn-700"><StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0" />{o.note}</p>}
          {o.order_type === 'delivery' && (
            <div className="flex items-start justify-between gap-2 text-ink-500">
              <p className="flex gap-1.5"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />{o.delivery_address || 'Position GPS uniquement'}</p>
              {o.delivery_lat != null && <a href={mapsLink(o.delivery_lat, o.delivery_lng)} target="_blank" className="badge-ok shrink-0"><Navigation className="h-3 w-3" />GPS</a>}
            </div>
          )}
          {o.order_type === 'delivery' && ['acceptee', 'en_preparation', 'prete', 'en_livraison'].includes(o.status) && (
            <div className="space-y-1.5">
              <select aria-label="Livreur" className={`input h-9 py-1 ${needsDriver ? 'border-warn-600' : ''}`} value={o.driver_id ?? ''} onChange={(e) => assignDriver(o, e.target.value)}>
                <option value="">{drivers.length ? 'Choisir un livreur (WhatsApp)' : 'Aucun livreur enregistré'}</option>
                {drivers.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
              </select>
              {(() => {
                const d = drivers.find((x) => x.id === o.driver_id);
                return d ? (
                  <button type="button" onClick={() => notifyDriver(o, d)} className="btn btn-sm h-8 w-full bg-[#25D366] text-white hover:bg-[#1ebe5a]">
                    <Send className="h-3.5 w-3.5" />Envoyer la course à {d.full_name.split(' ')[0]} sur WhatsApp
                  </button>
                ) : null;
              })()}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-ink-100 px-4 py-2.5">
          <span className="num font-semibold">{fcfa(o.total)}</span>
          <button onClick={() => patch(o, { payment_status: o.payment_status === 'paye' ? 'en_attente' : 'paye' })} className={o.payment_status === 'paye' ? 'badge-ok' : 'badge-neutral'}>
            {o.payment_status === 'paye' ? 'Payé' : 'Non payé'}
          </button>
        </div>
        <footer className="flex items-center gap-1 border-t border-ink-100 p-2">
          {next && <button onClick={() => patch(o, { status: next })} className={`${o.status === 'nouvelle' ? 'btn-primary' : 'btn-dark'} btn-sm flex-1`}>
            {next === 'livree' && o.order_type === 'pickup' ? 'Marquer récupérée' : ACTION_LABEL[next]}
          </button>}
          <a target="_blank" className="icon-btn" aria-label="WhatsApp" href={waLink(o.customer_phone, `Bonjour ${o.customer_name}, ${restaurant.name} vous écrit au sujet de votre commande n° ${o.order_number}.`)}><MessageCircle className="h-4 w-4" /></a>
          <a className="icon-btn" aria-label="Appeler" href={`tel:${o.customer_phone}`}><Phone className="h-4 w-4" /></a>
          <button className="icon-btn hover:text-red-700" aria-label="Annuler la commande" onClick={() => confirm(`Annuler la commande n° ${o.order_number} ?`) && patch(o, { status: 'annulee' })}><X className="h-4 w-4" /></button>
        </footer>
      </article>
    );
  }

  return (
    <>
      <PageHeader
        title="Commandes"
        description="Les nouvelles commandes arrivent automatiquement, avec une alerte sonore."
        actions={<>
          <button onClick={() => setSound(!sound)} className="btn-outline" aria-pressed={sound}>
            {sound ? <><Bell className="h-4 w-4" />Son activé</> : <><BellOff className="h-4 w-4" />Son coupé</>}
          </button>
          <div className="inline-flex rounded-md border border-ink-200 bg-white p-0.5" role="tablist">
            <button role="tab" aria-selected={view === 'board'} onClick={() => setView('board')} className={`rounded px-3 py-1.5 text-sm ${view === 'board' ? 'bg-ink-900 text-white' : 'text-ink-600'}`}>En cours <span className="num">({active.length})</span></button>
            <button role="tab" aria-selected={view === 'history'} onClick={() => setView('history')} className={`rounded px-3 py-1.5 text-sm ${view === 'history' ? 'bg-ink-900 text-white' : 'text-ink-600'}`}>Historique</button>
          </div>
        </>}
      />

      {view === 'board' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col) => {
            const list = active.filter((o) => col.statuses.includes(o.status) && (col.key !== 'road' || o.order_type === 'delivery'));
            return (
              <section key={col.key} className={`flex flex-col rounded-xl p-2 ${col.bg}`} aria-label={col.title}>
                <h2 className="flex items-center justify-between px-2 py-2 text-sm font-semibold text-ink-800">
                  <span className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${col.dot}`} aria-hidden />{col.title}</span>
                  <span className={`num rounded-full px-2 text-xs font-semibold ring-1 ${col.count}`}>{list.length}</span>
                </h2>
                <div className="space-y-2">
                  {list.length === 0 ? <p className="px-2 py-6 text-center text-xs text-ink-400">Rien pour l’instant</p> : list.map(card)}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          {history.length === 0 ? <p className="px-5 py-10 text-center text-sm text-ink-500">Aucune commande terminée sur les trois derniers jours.</p> : (
            <table className="table-base">
              <thead><tr><th>N°</th><th>Date</th><th>Client</th><th>Mode</th><th>Statut</th><th>Paiement</th><th className="text-right">Total</th></tr></thead>
              <tbody>
                {history.map((o) => (
                  <tr key={o.id}>
                    <td className="num font-medium">{o.order_number}</td>
                    <td className="num text-ink-500">{new Date(o.created_at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                    <td>{o.customer_name}<p className="text-xs text-ink-400">{o.customer_phone}</p></td>
                    <td className="text-ink-600">{o.order_type === 'delivery' ? 'Livraison' : 'À emporter'}</td>
                    <td><span className={STATUS_COLORS[o.status]}>{STATUS_LABELS[o.status]}</span></td>
                    <td>{o.payment_status === 'paye' ? <span className="badge-ok">Payé</span> : <span className="badge-neutral">Non payé</span>}</td>
                    <td className="num text-right font-medium">{fcfa(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </>
  );
}

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.22].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.25, ctx.currentTime + t);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.16);
    });
  } catch { /* navigateur sans audio */ }
}
