import Link from 'next/link';
import { Bike, ClipboardList, Search, SearchX, Store, UtensilsCrossed, Wallet } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import RestaurantCard from '@/components/RestaurantCard';
import DishCarousel, { type DishSlide } from '@/components/DishCarousel';
import { createClient } from '@/lib/supabase/server';
import { fcfa, today } from '@/lib/utils';
import type { Restaurant } from '@/lib/types';

export const dynamic = 'force-dynamic';

type Search = { q?: string; ville?: string; cuisine?: string; mdj?: string };
type BoardMenu = {
  restaurant_id: string;
  title: string | null;
  restaurants: { name: string; slug: string; city: string } | null;
  daily_menu_items: { special_price: number | null; quantity_available: number | null; menu_items: { id: string; name: string; price: number; image_url: string | null; is_available: boolean } | null }[];
};

export default async function Accueil({ searchParams }: { searchParams: Search }) {
  const supabase = createClient();
  const q = (searchParams.q ?? '').trim();
  const ville = (searchParams.ville ?? '').trim();
  const cuisine = (searchParams.cuisine ?? '').trim();
  const onlyMdj = searchParams.mdj === '1';
  const safe = q.replace(/[%,()]/g, '');

  let query = supabase.from('restaurants').select('*').eq('status', 'active').order('is_open', { ascending: false }).order('name');
  if (safe) query = query.or(`name.ilike.%${safe}%,description.ilike.%${safe}%,cuisine.ilike.%${safe}%`);
  if (ville) query = query.eq('city', ville);
  if (cuisine) query = query.eq('cuisine', cuisine);

  const [{ data }, { data: board }, { data: all }] = await Promise.all([
    query,
    supabase.from('daily_menus')
      .select('restaurant_id, title, restaurants(name, slug, city), daily_menu_items(special_price, quantity_available, menu_items(id, name, price, image_url, is_available))')
      .eq('menu_date', today()).eq('is_published', true).limit(12),
    supabase.from('restaurants').select('city, cuisine').eq('status', 'active'),
  ]);

  const menus = (board ?? []) as unknown as BoardMenu[];
  const mdjMap = new Map(menus.map((m) => [m.restaurant_id, m.title]));
  let restaurants = (data ?? []) as Restaurant[];
  if (onlyMdj) restaurants = restaurants.filter((r) => mdjMap.has(r.id));

  // Plats du jour disponibles, tous restaurants confondus
  const allDishes = menus.flatMap((m) => m.daily_menu_items
    .filter((d) => d.menu_items && d.menu_items.is_available && d.quantity_available !== 0)
    .map((d) => ({
      id: d.menu_items!.id,
      name: d.menu_items!.name,
      image: d.menu_items!.image_url,
      price: d.special_price ?? d.menu_items!.price,
      oldPrice: d.special_price != null ? d.menu_items!.price : null,
      resto: m.restaurants?.name ?? '',
      slug: m.restaurants?.slug ?? '',
    })));
  // Le carrousel montre les plats avec photo, en alternant les restaurants
  const byResto = new Map<string, typeof allDishes>();
  allDishes.filter((d) => d.image).forEach((d) => byResto.set(d.slug, [...(byResto.get(d.slug) ?? []), d]));
  const interleaved: typeof allDishes = [];
  for (let round = 0; interleaved.length < 10; round++) {
    const batch = Array.from(byResto.values()).map((l) => l[round]).filter(Boolean);
    if (!batch.length) break;
    interleaved.push(...batch);
  }
  const slides: DishSlide[] = interleaved.slice(0, 10).map((d) => ({
    id: d.id, name: d.name, image: d.image!, price: d.price, oldPrice: d.oldPrice, subtitle: d.resto, href: `/r/${d.slug}#menu-du-jour`,
  }));
  const inCarousel = new Set(slides.map((s) => s.id));
  const dishes = allDishes.filter((d) => !inCarousel.has(d.id)).slice(0, slides.length ? 4 : 7);

  const villes = Array.from(new Set((all ?? []).map((r: { city: string }) => r.city).filter(Boolean))).sort();
  const cuisines = Array.from(new Set((all ?? []).map((r: { cuisine: string | null }) => r.cuisine).filter(Boolean) as string[])).sort();
  const filtered = Boolean(q || ville || cuisine || onlyMdj);
  const dateLabel = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <SiteHeader />

      <section className="pagne relative overflow-hidden bg-ink-900 text-white">
        <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="font-display text-[2.6rem] font-extrabold leading-[1.02] text-white sm:text-6xl lg:text-[4.25rem]">
              Qu’est-ce qu’on mange aujourd’hui&nbsp;?
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink-200">
              Les restaurants publient leur menu chaque matin. Choisissez, commandez en livraison ou à emporter, payez à la réception.
            </p>

            <form action="/#restaurants" className="mx-auto mt-8 max-w-2xl rounded-xl bg-white p-2 text-left text-ink-900 shadow-xl shadow-ink-950/30">
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="relative flex-1">
                  <span className="sr-only">Rechercher</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  <input name="q" defaultValue={q} placeholder="Restaurant, plat, cuisine" className="input h-11 border-0 pl-9 focus:ring-0" />
                </label>
                <select name="ville" defaultValue={ville} className="input h-11 sm:w-44" aria-label="Ville">
                  <option value="">Toutes les villes</option>
                  {villes.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
                <button className="btn-primary h-11">Rechercher</button>
              </div>
            </form>
          </div>

          <div className="mt-14 text-center sm:mt-16">
            <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-white sm:text-3xl">
              <span className="h-2.5 w-2.5 rounded-full bg-mangue-500" aria-hidden />Au menu aujourd’hui
            </h2>
            <p className="mt-1 text-sm capitalize text-ink-300">{dateLabel}</p>
          </div>
        </div>

        {slides.length > 0 && (
          <div className="mx-auto mt-6 max-w-6xl">
            <DishCarousel slides={slides} variant="bare" label="Plats du jour des restaurants" slideWidth="w-[66%] sm:w-[38%] lg:w-[27%]" />
          </div>
        )}

        <div className="mx-auto max-w-3xl px-4 pb-14 sm:px-6 sm:pb-16">
          {dishes.length > 0 ? (
            <div className={slides.length ? 'mt-4' : 'mt-6'}>
              {slides.length > 0 && <p className="mb-2 text-center text-sm text-ink-300">Aussi au menu</p>}
              <ul className="divide-y divide-white/10 rounded-xl border border-white/10 bg-ink-950/40 px-5">
                {dishes.map((d, i) => (
                  <li key={i}>
                    <Link href={`/r/${d.slug}#menu-du-jour`} className="group flex items-baseline gap-3 py-3">
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-white group-hover:text-mangue-300">{d.name}</span>
                        <span className="block truncate text-sm text-ink-300">{d.resto}</span>
                      </span>
                      <span className="flex-1 translate-y-[-4px] border-b border-dotted border-white/20" aria-hidden />
                      <span className="num shrink-0 font-semibold text-mangue-300">{fcfa(d.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : slides.length > 0 ? null : (
            <div className="mt-6 rounded-xl border border-dashed border-white/15 py-10 text-center">
              <UtensilsCrossed className="mx-auto h-6 w-6 text-ink-400" />
              <p className="mt-3 text-sm text-ink-300">Les menus du jour s’affichent ici dès qu’un restaurant les publie.</p>
            </div>
          )}
        </div>
        <div className="pagne-band absolute inset-x-0 bottom-0 h-1" aria-hidden />
      </section>

      <main id="restaurants" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">Restaurants</h2>
            <p className="num mt-1 text-sm text-ink-500">{restaurants.length} résultat{restaurants.length > 1 ? 's' : ''}{filtered ? ' pour votre recherche' : ''}</p>
          </div>
          <form className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="q" value={q} />
            <input type="hidden" name="ville" value={ville} />
            <select name="cuisine" defaultValue={cuisine} className="input h-9 w-auto py-1" aria-label="Cuisine">
              <option value="">Toutes les cuisines</option>
              {cuisines.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <label className="inline-flex h-9 items-center gap-2 rounded-md border border-ink-200 bg-white px-3 text-sm">
              <input type="checkbox" name="mdj" value="1" defaultChecked={onlyMdj} className="accent-piment-600" />
              Menu du jour publié
            </label>
            <button className="btn-outline btn-sm h-9">Appliquer</button>
            {filtered && <Link href="/#restaurants" className="btn-ghost btn-sm h-9">Effacer</Link>}
          </form>
        </div>

        {restaurants.length === 0 ? (
          <div className="card mt-6 flex flex-col items-center px-6 py-14 text-center">
            <SearchX className="h-6 w-6 text-ink-300" />
            <p className="mt-3 font-medium">Aucun restaurant ne correspond</p>
            <p className="mt-1 text-sm text-ink-500">Essayez une autre ville ou retirez un filtre.</p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((r) => <RestaurantCard key={r.id} r={r} menuTitle={mdjMap.has(r.id) ? mdjMap.get(r.id) ?? null : undefined} />)}
          </div>
        )}
      </main>

      <section className="border-t border-ink-100 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-semibold">Commander en trois étapes</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {[
              { icon: ClipboardList, t: 'Choisissez vos plats', d: 'Parcourez le menu du jour et la carte, ajoutez au panier.' },
              { icon: Bike, t: 'Livraison ou à emporter', d: 'Indiquez votre adresse et un repère, ou passez récupérer votre commande.' },
              { icon: Wallet, t: 'Payez à la réception', d: 'Suivez la préparation en direct, puis réglez en espèces.' },
            ].map((s, i) => (
              <li key={s.t} className="flex gap-4">
                <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink-200 text-sm font-semibold text-ink-700">{i + 1}</span>
                <div>
                  <p className="flex items-center gap-2 font-semibold"><s.icon className="h-4 w-4 text-piment-600" />{s.t}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-500">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-mangue-400">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <h2 className="text-2xl font-semibold">Vous tenez un restaurant&nbsp;?</h2>
            <p className="mt-2 text-ink-800">Publiez votre menu du jour, recevez les commandes en direct et suivez vos livreurs depuis un seul écran.</p>
          </div>
          <Link href="/inscription" className="btn-dark btn-lg"><Store className="h-4 w-4" />Ajouter mon restaurant</Link>
        </div>
      </section>

      <SiteFooter />
    </>
  );
}
