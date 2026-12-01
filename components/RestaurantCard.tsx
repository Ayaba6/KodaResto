import Link from 'next/link';
import { Bike, MapPin, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { fcfa } from '@/lib/utils';
import type { Restaurant } from '@/lib/types';

export default function RestaurantCard({ r, menuTitle }: { r: Restaurant; menuTitle?: string | null }) {
  return (
    <Link href={`/r/${r.slug}`} className="group flex flex-col overflow-hidden rounded-lg border border-ink-100 bg-white transition-colors hover:border-ink-300">
      <div className="relative aspect-[16/9] bg-ink-900">
        {r.cover_url
          ? <img src={r.cover_url} alt="" className="h-full w-full object-cover" />
          : <div className="pagne flex h-full items-center justify-center bg-gradient-to-br from-ink-800 to-ink-950"><span className="font-display text-5xl font-extrabold text-mangue-400/90">{r.name[0]}</span></div>}
        <div className="absolute left-3 top-3 flex gap-1.5">
          {menuTitle !== undefined && <span className="badge bg-mangue-400 font-semibold text-ink-900 ring-mangue-500"><UtensilsCrossed className="h-3 w-3" />Menu du jour</span>}
          {!r.is_open && <span className="badge bg-ink-900 text-white ring-ink-900">Fermé</span>}
        </div>
      </div>
      <div className="flex flex-1 gap-3 p-4">
        <div className="-mt-9 h-12 w-12 shrink-0 overflow-hidden rounded-md border-2 border-white bg-white shadow-sm">
          {r.logo_url ? <img src={r.logo_url} alt="" className="h-full w-full object-cover" />
            : <div className="flex h-full items-center justify-center bg-ink-900 font-display text-lg font-extrabold text-mangue-400">{r.name[0]}</div>}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold group-hover:text-piment-600">{r.name}</h3>
          {r.cuisine && <p className="truncate text-sm text-ink-500">{r.cuisine}</p>}
          {menuTitle && <p className="mt-1 truncate text-sm text-piment-700">{menuTitle}</p>}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
            <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{r.city}</span>
            {r.accepts_delivery
              ? <span className="inline-flex items-center gap-1"><Bike className="h-3.5 w-3.5" />{r.delivery_fee ? fcfa(r.delivery_fee) : 'Livraison offerte'}</span>
              : <span className="inline-flex items-center gap-1"><ShoppingBag className="h-3.5 w-3.5" />À emporter</span>}
          </div>
        </div>
      </div>
    </Link>
  );
}
