'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, Bike, CheckCircle2, ChefHat, Loader2, MapPin, MessageCircle, PackageCheck, Phone, Receipt, XCircle, type LucideIcon } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import { createClient } from '@/lib/supabase/client';
import { fcfa, waLink } from '@/lib/utils';
import type { Order, OrderItem, OrderStatus } from '@/lib/types';

type Tracking = {
  order: Order;
  restaurant: { name: string; slug: string; phone: string | null; whatsapp: string | null; address: string | null };
  driver: { full_name: string; phone: string } | null;
  items: OrderItem[];
};

type Step = { s: OrderStatus; label: string; icon: LucideIcon; text: string };

export default function SuiviCommande({ params }: { params: { code: string } }) {
  const [data, setData] = useState<Tracking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    let stop = false;
    async function load() {
      const { data } = await supabase.rpc('get_order_by_code', { p_code: params.code });
      if (!stop) { setData((data as Tracking) ?? null); setLoading(false); }
    }
    load();
    const t = setInterval(load, 15000);
    return () => { stop = true; clearInterval(t); };
  }, [params.code]);

  if (loading) return <><SiteHeader /><div className="flex justify-center p-16"><Loader2 className="h-6 w-6 animate-spin text-ink-300" /></div></>;
  if (!data) return (
    <><SiteHeader />
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="font-medium">Commande introuvable</p>
        <p className="mt-1 text-sm text-ink-500">Vérifiez le lien reçu ou contactez le restaurant.</p>
      </div>
    </>
  );

  const { order, restaurant, driver, items } = data;
  const delivery = order.order_type === 'delivery';
  const steps: Step[] = [
    { s: 'nouvelle', label: 'Commande reçue', icon: Receipt, text: 'Le restaurant a bien reçu votre commande.' },
    { s: 'acceptee', label: 'Acceptée', icon: CheckCircle2, text: 'Le restaurant a confirmé votre commande.' },
    { s: 'en_preparation', label: 'En préparation', icon: ChefHat, text: 'Votre repas est en cuisine.' },
    { s: 'prete', label: 'Prête', icon: PackageCheck, text: delivery ? 'En attente du livreur.' : 'Vous pouvez venir la récupérer.' },
    ...(delivery ? [{ s: 'en_livraison' as OrderStatus, label: 'En route', icon: Bike, text: 'Le livreur est en chemin.' }] : []),
    { s: 'livree', label: delivery ? 'Livrée' : 'Récupérée', icon: BadgeCheck, text: 'Bon appétit !' },
  ];
  const current = steps.findIndex((x) => x.s === order.status);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-ink-500">{restaurant.name}</p>
            <h1 className="num text-3xl font-semibold">Commande n° {order.order_number}</h1>
          </div>
          <div className="text-right">
            <p className="text-xs text-ink-500">Code de suivi</p>
            <p className="num text-lg font-semibold tracking-wider">{order.tracking_code}</p>
          </div>
        </div>
        <p className="mt-2 text-sm text-ink-500">Cette page se met à jour toute seule. Gardez-la ouverte ou enregistrez le lien.</p>

        <div className="card mt-6 p-5 sm:p-6">
          {order.status === 'annulee' ? (
            <div className="flex gap-3 text-red-800">
              <XCircle className="h-5 w-5 shrink-0" />
              <div><p className="font-semibold">Commande annulée</p><p className="text-sm">Contactez le restaurant pour en savoir plus.</p></div>
            </div>
          ) : (
            <ol className="relative">
              {steps.map((st, i) => {
                const done = i < current, active = i === current;
                return (
                  <li key={st.s} className="relative flex gap-4 pb-6 last:pb-0">
                    {i < steps.length - 1 && <span className={`absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-px ${done ? 'bg-ink-900' : 'bg-ink-100'}`} aria-hidden />}
                    <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${active ? 'border-bissap-600 bg-bissap-600 text-white' : done ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-white text-ink-300'}`}>
                      <st.icon className="h-4 w-4" />
                    </span>
                    <div className="pt-1.5">
                      <p className={`font-medium ${active ? 'text-ink-900' : done ? 'text-ink-700' : 'text-ink-400'}`}>{st.label}</p>
                      {active && <p className="mt-0.5 text-sm text-ink-500">{st.text}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          {driver && order.status === 'en_livraison' && (
            <div className="mt-6 flex items-center justify-between gap-3 rounded-md bg-ink-50 p-4 text-sm">
              <span className="flex items-center gap-2"><Bike className="h-4 w-4 text-ink-500" />Livreur : <b>{driver.full_name}</b></span>
              <a href={`tel:${driver.phone}`} className="btn-outline btn-sm"><Phone className="h-3.5 w-3.5" />Appeler</a>
            </div>
          )}
        </div>

        <div className="card mt-4 p-5 sm:p-6">
          <h2 className="section-title">Récapitulatif</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {items.map((it, i) => (
              <li key={i} className="flex justify-between gap-3"><span><span className="num font-medium">{it.quantity}×</span> {it.name}</span><span className="num">{fcfa(it.line_total)}</span></li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t border-ink-100 pt-4 text-sm">
            {order.delivery_fee > 0 && <div className="flex justify-between text-ink-500"><dt>Livraison</dt><dd className="num">{fcfa(order.delivery_fee)}</dd></div>}
            <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd className="num">{fcfa(order.total)}</dd></div>
            <div className="flex justify-between text-ink-500"><dt>Paiement</dt><dd>{order.payment_status === 'paye' ? 'Réglé' : 'En espèces à la réception'}</dd></div>
          </dl>
          <p className="mt-4 flex items-start gap-2 text-sm text-ink-600">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
            {delivery ? (order.delivery_address || (order.delivery_lat != null ? 'Position GPS partagée' : '')) : `À récupérer${restaurant.address ? ` : ${restaurant.address}` : ' au restaurant'}`}
          </p>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          {restaurant.whatsapp && (
            <a target="_blank" href={waLink(restaurant.whatsapp, `Bonjour, je vous écris au sujet de ma commande n° ${order.order_number} (code ${order.tracking_code}).`)} className="btn-outline flex-1">
              <MessageCircle className="h-4 w-4" />Écrire au restaurant
            </a>
          )}
          <Link href={`/r/${restaurant.slug}`} className="btn-ghost flex-1">Revenir au menu</Link>
        </div>
      </main>
    </>
  );
}
