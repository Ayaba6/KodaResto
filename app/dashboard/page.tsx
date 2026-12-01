'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bike, BookOpen, Camera, Check, ChevronRight, Hourglass, ImagePlus, Receipt, ShoppingBasket, TrendingUp, UtensilsCrossed } from 'lucide-react';
import PhotoProgress from '@/components/PhotoProgress';
import { createClient } from '@/lib/supabase/client';
import { useRestaurant } from '@/components/RestaurantContext';
import { PageHeader, StatCard } from '@/components/ui';
import { fcfa, STATUS_COLORS, STATUS_LABELS, today } from '@/lib/utils';
import type { Order } from '@/lib/types';

export default function VueEnsemble() {
  const { restaurant } = useRestaurant();
  const [orders, setOrders] = useState<Order[]>([]);
  const [hasMdj, setHasMdj] = useState(false);
  const [itemsCount, setItemsCount] = useState(0);
  const [withPhoto, setWithPhoto] = useState(0);
  const [driversCount, setDriversCount] = useState(0);
  const [loaded, setLoaded] = useState(0); // nombre de requêtes terminées (évite un clignotement de la mise en route)
  const ready = loaded >= 3;

  useEffect(() => {
    const supabase = createClient();
    supabase.from('orders').select('*').eq('restaurant_id', restaurant.id).gte('created_at', `${today()}T00:00:00Z`).order('created_at', { ascending: false })
      .then(({ data }) => setOrders((data ?? []) as Order[]));
    supabase.from('daily_menus').select('id').eq('restaurant_id', restaurant.id).eq('menu_date', today()).eq('is_published', true).maybeSingle()
      .then(({ data }) => { setHasMdj(!!data); setLoaded((n) => n + 1); });
    supabase.from('menu_items').select('id, image_url').eq('restaurant_id', restaurant.id).then(({ data }) => {
      const list = (data ?? []) as { id: string; image_url: string | null }[];
      setItemsCount(list.length);
      setWithPhoto(list.filter((i) => !!i.image_url).length);
      setLoaded((n) => n + 1);
    });
    supabase.from('drivers').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurant.id).then(({ count }) => { setDriversCount(count ?? 0); setLoaded((n) => n + 1); });
  }, [restaurant.id]);

  const valid = orders.filter((o) => o.status !== 'annulee');
  const delivered = orders.filter((o) => o.status === 'livree');
  const inProgress = orders.filter((o) => !['livree', 'annulee'].includes(o.status));
  const avg = valid.length ? Math.round(valid.reduce((s, o) => s + o.total, 0) / valid.length) : 0;

  const steps = [
    { done: itemsCount > 0, href: '/dashboard/menu', icon: BookOpen, text: 'Ajouter vos plats à la carte' },
    { done: hasMdj, href: '/dashboard/menu-du-jour', icon: UtensilsCrossed, text: 'Publier le menu du jour' },
    { done: !!restaurant.cover_url, href: '/dashboard/parametres#images', icon: Camera, text: 'Ajouter une photo de couverture' },
    { done: itemsCount > 0 && withPhoto === itemsCount, href: '/dashboard/menu?photos=manquantes', icon: ImagePlus, text: 'Mettre une photo sur chaque plat' },
    { done: !!restaurant.logo_url && !!restaurant.address, href: '/dashboard/parametres', icon: ImagePlus, text: 'Ajouter logo, adresse et frais de livraison' },
    { done: driversCount > 0, href: '/dashboard/livreurs', icon: Bike, text: 'Enregistrer vos livreurs' },
  ];
  const todo = steps.filter((s) => !s.done).length;
  const dateLabel = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <PageHeader title="Vue d’ensemble" description={<span className="capitalize">{dateLabel}</span>}
        actions={<Link href="/dashboard/commandes" className="btn-primary"><Receipt className="h-4 w-4" />Voir les commandes</Link>} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard tone="piment" icon={Receipt} label="Commandes du jour" value={String(valid.length)} />
        <StatCard tone="mangue" icon={Hourglass} label="En cours" value={String(inProgress.length)} />
        <StatCard tone="solid" icon={TrendingUp} label="Encaissé (livrées)" value={fcfa(delivered.reduce((s, o) => s + o.total, 0))} />
        <StatCard tone="ok" icon={ShoppingBasket} label="Panier moyen" value={fcfa(avg)} />
      </div>

      <div className="mt-6">
        {ready && <PhotoProgress withPhoto={withPhoto} total={itemsCount} hasCover={!!restaurant.cover_url} />}
      </div>

      <div className={`mt-6 grid gap-6 ${ready && todo > 0 ? 'lg:grid-cols-[1fr_360px]' : ''}`}>
        <section className="card">
          <div className="flex items-center justify-between rounded-t-lg border-b border-piment-100 bg-piment-50 px-5 py-4">
            <h2 className="section-title flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-md bg-piment-600 text-white"><Receipt className="h-4 w-4" /></span>Dernières commandes</h2>
            <Link href="/dashboard/commandes" className="btn-ghost btn-sm">Tout voir</Link>
          </div>
          {orders.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-500">Aucune commande aujourd’hui pour l’instant.</p>
          ) : (
            <table className="table-base">
              <thead><tr><th>N°</th><th>Client</th><th>Heure</th><th>Statut</th><th className="text-right">Total</th></tr></thead>
              <tbody>
                {orders.slice(0, 8).map((o) => (
                  <tr key={o.id}>
                    <td className="num font-medium">{o.order_number}</td>
                    <td>{o.customer_name}</td>
                    <td className="num text-ink-500">{new Date(o.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</td>
                    <td><span className={STATUS_COLORS[o.status]}>{STATUS_LABELS[o.status]}</span></td>
                    <td className="num text-right font-medium">{fcfa(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Disparaît dès que toutes les étapes sont faites */}
        {ready && todo > 0 && (
          <section className="card h-fit">
            <div className="rounded-t-lg border-b border-mangue-200 bg-mangue-50 px-5 py-4">
              <h2 className="section-title flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-md bg-mangue-400 text-ink-900"><Check className="h-4 w-4" /></span>Mise en route</h2>
              <p className="mt-0.5 text-sm text-ink-500">{todo === 0 ? 'Tout est prêt.' : `${todo} étape${todo > 1 ? 's' : ''} restante${todo > 1 ? 's' : ''}`}</p>
            </div>
            <ul className="divide-y divide-ink-100">
              {steps.map((s) => (
                <li key={s.href}>
                  <Link href={s.href} className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-ink-50">
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${s.done ? 'bg-ok-600 text-white' : 'border border-ink-200 text-ink-400'}`}>
                      {s.done ? <Check className="h-3.5 w-3.5" /> : <s.icon className="h-3.5 w-3.5" />}
                    </span>
                    <span className={`flex-1 ${s.done ? 'text-ink-400' : ''}`}>{s.text}</span>
                    <ChevronRight className="h-4 w-4 text-ink-300" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
