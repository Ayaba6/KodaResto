import { notFound } from 'next/navigation';
import { Bike, Clock, MapPin, MessageCircle, Phone, ShoppingBag, Wallet } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import RestaurantMenu from '@/components/RestaurantMenu';
import { createClient } from '@/lib/supabase/server';
import { fcfa, today, waLink } from '@/lib/utils';
import type { Category, DailyMenu, DailyMenuItem, MenuItem, Restaurant } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const supabase = createClient();
  const { data } = await supabase.from('restaurants').select('name, description, city, cover_url').eq('slug', params.slug).maybeSingle();
  if (!data) return { title: 'Restaurant introuvable | KodaResto' };
  return {
    title: `${data.name}, ${data.city} | KodaResto`,
    description: data.description ?? `Menu du jour et commande en ligne chez ${data.name}.`,
    openGraph: { title: data.name, description: data.description ?? undefined, images: data.cover_url ? [data.cover_url] : undefined },
  };
}

export default async function RestaurantPage({ params }: { params: { slug: string } }) {
  const supabase = createClient();
  const { data: r } = await supabase.from('restaurants').select('*').eq('slug', params.slug).maybeSingle();
  if (!r) notFound();
  const restaurant = r as Restaurant;

  const [{ data: cats }, { data: items }, { data: menu }] = await Promise.all([
    supabase.from('menu_categories').select('*').eq('restaurant_id', restaurant.id).order('position'),
    supabase.from('menu_items').select('*').eq('restaurant_id', restaurant.id).order('name'),
    supabase.from('daily_menus').select('*').eq('restaurant_id', restaurant.id).eq('menu_date', today()).eq('is_published', true).maybeSingle(),
  ]);
  let dailyItems: DailyMenuItem[] = [];
  if (menu) {
    const { data } = await supabase.from('daily_menu_items').select('*').eq('daily_menu_id', (menu as DailyMenu).id);
    dailyItems = (data ?? []) as DailyMenuItem[];
  }

  const facts = [
    restaurant.address || restaurant.city ? { icon: MapPin, text: [restaurant.address, restaurant.city].filter(Boolean).join(', ') } : null,
    restaurant.opening_hours ? { icon: Clock, text: restaurant.opening_hours } : null,
    restaurant.accepts_delivery ? { icon: Bike, text: restaurant.delivery_fee ? `Livraison ${fcfa(restaurant.delivery_fee)}` : 'Livraison offerte' } : null,
    restaurant.accepts_pickup ? { icon: ShoppingBag, text: 'À emporter' } : null,
    restaurant.min_order > 0 ? { icon: Wallet, text: `Minimum ${fcfa(restaurant.min_order)}` } : null,
  ].filter(Boolean) as { icon: typeof MapPin; text: string }[];

  return (
    <>
      <SiteHeader />
      <div className="pagne relative h-48 bg-ink-900 sm:h-64">
        {restaurant.cover_url && <img src={restaurant.cover_url} alt="" className="h-full w-full object-cover opacity-90" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/60 to-transparent" />
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative -mt-16 rounded-xl border border-ink-100 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-ink-100 bg-white">
              {restaurant.logo_url ? <img src={restaurant.logo_url} alt="" className="h-full w-full object-cover" />
                : <div className="flex h-full items-center justify-center bg-ink-900 font-display text-3xl font-extrabold text-mangue-400">{restaurant.name[0]}</div>}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold sm:text-3xl">{restaurant.name}</h1>
                <span className={restaurant.is_open ? 'badge-ok' : 'badge-neutral'}>
                  <span className={`h-1.5 w-1.5 rounded-full ${restaurant.is_open ? 'bg-ok-600' : 'bg-ink-400'}`} />
                  {restaurant.is_open ? 'Ouvert' : 'Fermé'}
                </span>
                {restaurant.status !== 'active' && <span className="badge-warn">Aperçu, non publié</span>}
              </div>
              {restaurant.cuisine && <p className="mt-0.5 text-ink-500">{restaurant.cuisine}</p>}
              {restaurant.description && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-700">{restaurant.description}</p>}
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-600">
                {facts.map((f) => <li key={f.text} className="inline-flex items-center gap-1.5"><f.icon className="h-4 w-4 text-ink-400" />{f.text}</li>)}
              </ul>
            </div>
            <div className="flex gap-2">
              {restaurant.phone && <a href={`tel:${restaurant.phone}`} className="btn-outline" aria-label="Appeler"><Phone className="h-4 w-4" /><span className="sm:hidden lg:inline">Appeler</span></a>}
              {restaurant.whatsapp && <a href={waLink(restaurant.whatsapp)} target="_blank" className="btn-outline"><MessageCircle className="h-4 w-4" />WhatsApp</a>}
            </div>
          </div>
        </div>

        <RestaurantMenu
          restaurant={restaurant}
          categories={(cats ?? []) as Category[]}
          items={(items ?? []) as MenuItem[]}
          dailyMenu={(menu ?? null) as DailyMenu | null}
          dailyItems={dailyItems}
        />
      </div>
      <SiteFooter />
    </>
  );
}
