'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Bike, CheckCircle2, Crosshair, GalleryHorizontal, List, Loader2, MapPin, Minus, Plus, ShoppingBag, UtensilsCrossed, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import DishCarousel, { type DishSlide } from './DishCarousel';
import FocusCarousel from './FocusCarousel';
import { errMsg, fcfa } from '@/lib/utils';
import type { Category, DailyMenu, DailyMenuItem, MenuItem, Restaurant } from '@/lib/types';

type Position = { lat: number; lng: number; accuracy: number };

const GEO_ERRORS: Record<number, string> = {
  1: 'Vous avez refusé le partage de position. Vous pouvez l’autoriser dans les réglages du navigateur, ou indiquer votre adresse.',
  2: 'Position introuvable pour le moment. Indiquez votre adresse ou réessayez.',
  3: 'La localisation a pris trop de temps. Réessayez ou indiquez votre adresse.',
};

/** Demande la position GPS du client au navigateur. */
function getPosition(): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) { reject({ code: 2 }); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) }),
      (e) => reject({ code: e.code }),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  });
}

type Props = { restaurant: Restaurant; categories: Category[]; items: MenuItem[]; dailyMenu: DailyMenu | null; dailyItems: DailyMenuItem[] };

export default function RestaurantMenu({ restaurant, categories, items, dailyMenu, dailyItems }: Props) {
  const router = useRouter();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [checkout, setCheckout] = useState(false);
  const [view, setView] = useState<'carousel' | 'list'>('carousel');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [pos, setPos] = useState<Position | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', type: restaurant.accepts_delivery ? 'delivery' : 'pickup', address: '', note: '' });

  const dailyMap = useMemo(() => new Map(dailyItems.map((d) => [d.menu_item_id, d])), [dailyItems]);
  const priceOf = (it: MenuItem) => dailyMap.get(it.id)?.special_price ?? it.price;
  const stockOf = (it: MenuItem) => dailyMap.get(it.id)?.quantity_available ?? null;
  const canOrder = restaurant.is_open && restaurant.status === 'active';

  const daily = items.filter((i) => dailyMap.has(i.id) && i.is_available);
  const dailySlides: DishSlide[] = daily
    .filter((i) => i.image_url && stockOf(i) !== 0)
    .map((i) => ({ id: i.id, name: i.name, image: i.image_url!, price: priceOf(i), oldPrice: dailyMap.get(i.id)?.special_price != null ? i.price : null, subtitle: i.description ?? undefined }));
  const groups = categories.map((c) => ({ id: c.id, name: c.name, list: items.filter((i) => i.category_id === c.id) }));
  const loose = items.filter((i) => !i.category_id || !categories.some((c) => c.id === i.category_id));
  if (loose.length) groups.push({ id: 'autres', name: 'Autres', list: loose });
  const visibleGroups = groups.filter((g) => g.list.length);

  const lines = Object.entries(cart).filter(([, q]) => q > 0).map(([id, q]) => {
    const it = items.find((i) => i.id === id)!;
    return { it, q, total: priceOf(it) * q };
  });
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const fee = form.type === 'delivery' ? restaurant.delivery_fee : 0;
  const count = lines.reduce((s, l) => s + l.q, 0);
  const missing = Math.max(0, restaurant.min_order - subtotal);

  function add(it: MenuItem, delta: number) {
    setCart((c) => {
      const stock = stockOf(it);
      let q = Math.max(0, (c[it.id] ?? 0) + delta);
      if (stock !== null) q = Math.min(q, stock);
      return { ...c, [it.id]: q };
    });
  }

  async function locate(): Promise<Position | null> {
    setLocating(true);
    setGeoError('');
    try {
      const p = await getPosition();
      setPos(p);
      return p;
    } catch (err) {
      setGeoError(GEO_ERRORS[(err as { code: number }).code] ?? GEO_ERRORS[2]);
      return null;
    } finally {
      setLocating(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (missing > 0) { setError(`Ajoutez encore ${fcfa(missing)} pour atteindre le minimum de commande.`); return; }
    let position = pos;
    if (form.type === 'delivery' && !position) {
      position = await locate(); // demande la position juste avant l'envoi
      if (!position && !form.address.trim()) { setError('Partagez votre position ou indiquez une adresse de livraison.'); return; }
    }
    setSending(true);
    const { data, error } = await createClient().rpc('create_order', {
      p_restaurant_id: restaurant.id, p_customer_name: form.name, p_customer_phone: form.phone,
      p_order_type: form.type, p_delivery_address: form.address, p_note: form.note, p_payment_method: 'especes',
      p_items: lines.map((l) => ({ id: l.it.id, qty: l.q })),
      p_lat: form.type === 'delivery' ? position?.lat ?? null : null,
      p_lng: form.type === 'delivery' ? position?.lng ?? null : null,
      p_accuracy: form.type === 'delivery' ? position?.accuracy ?? null : null,
    });
    setSending(false);
    if (error) { setError(errMsg(error)); return; }
    router.push(`/commande/${data}`);
  }

  function stepper(it: MenuItem) {
    const q = cart[it.id] ?? 0;
    if (q === 0) {
      return (
        <button onClick={() => add(it, 1)} className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-800 hover:border-piment-600 hover:text-piment-700" aria-label={`Ajouter ${it.name}`}>
          <Plus className="h-4 w-4" />
        </button>
      );
    }
    return (
      <div className="inline-flex h-9 items-center rounded-md bg-ink-900 text-white">
        <button onClick={() => add(it, -1)} className="flex h-9 w-9 items-center justify-center" aria-label="Retirer un"><Minus className="h-4 w-4" /></button>
        <span className="num w-5 text-center text-sm font-semibold">{q}</span>
        <button onClick={() => add(it, 1)} className="flex h-9 w-9 items-center justify-center" aria-label="Ajouter un"><Plus className="h-4 w-4" /></button>
      </div>
    );
  }

  /** Carte d'un plat pour le carrousel par catégorie */
  function dishCard(it: MenuItem) {
    const special = dailyMap.get(it.id)?.special_price;
    const stock = stockOf(it);
    const soldOut = !it.is_available || stock === 0;
    const q = cart[it.id] ?? 0;
    return (
      <article className="overflow-hidden rounded-2xl bg-white shadow-lg shadow-ink-900/10 ring-1 ring-ink-100">
        <div className="relative aspect-[4/5]">
          {it.image_url
            ? <img src={it.image_url} alt="" draggable={false} loading="lazy" className={`pointer-events-none h-full w-full object-cover ${soldOut ? 'grayscale' : ''}`} />
            : (
              <div className="pagne flex h-full w-full items-center justify-center bg-gradient-to-br from-ink-800 to-ink-950">
                <span className="font-display text-7xl font-extrabold text-mangue-400/90">{it.name[0]}</span>
              </div>
            )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/15 to-transparent" aria-hidden />
          <div className="absolute left-3 top-3 flex flex-wrap gap-1">
            {dailyMap.has(it.id) && <span className="badge bg-mangue-400 font-semibold text-ink-900 ring-mangue-500">Menu du jour</span>}
            {stock !== null && stock > 0 && <span className="badge bg-white text-warn-700 ring-white">{stock} restante{stock > 1 ? 's' : ''}</span>}
            {soldOut && <span className="badge bg-ink-900 text-white ring-ink-900">Épuisé</span>}
          </div>
          <div className="absolute inset-x-0 bottom-0 p-4 text-white">
            <h4 className="line-clamp-2 font-display text-lg font-bold leading-tight text-white">{it.name}</h4>
            {it.description && <p className="mt-1 line-clamp-2 text-xs leading-snug text-white/75">{it.description}</p>}
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="inline-flex flex-col">
                <span className="num whitespace-nowrap rounded-md bg-mangue-400 px-2 py-0.5 text-sm font-semibold text-ink-900">{fcfa(priceOf(it))}</span>
                {special != null && special !== it.price && <span className="num mt-0.5 text-[11px] text-white/60 line-through">{fcfa(it.price)}</span>}
              </span>
              {canOrder && !soldOut && (q === 0
                ? <button type="button" onClick={() => add(it, 1)} className="btn-primary h-9 w-9 shrink-0 rounded-full p-0 sm:w-auto sm:rounded-md sm:px-3" aria-label={`Ajouter ${it.name}`}><Plus className="h-4 w-4" /><span className="hidden sm:inline">Ajouter</span></button>
                : <div className="rounded-md ring-2 ring-white/80">{stepper(it)}</div>)}
            </div>
          </div>
        </div>
      </article>
    );
  }

  function itemRow(it: MenuItem) {
    const special = dailyMap.get(it.id)?.special_price;
    const stock = stockOf(it);
    const soldOut = !it.is_available || stock === 0;
    return (
      <div className={`flex gap-4 py-4 ${soldOut ? 'opacity-50' : ''}`}>
        <div className="min-w-0 flex-1">
          <h4 className="font-medium">{it.name}</h4>
          {it.description && <p className="mt-0.5 line-clamp-2 text-sm text-ink-500">{it.description}</p>}
          <div className="mt-2 flex flex-wrap items-baseline gap-2 text-sm">
            <span className="num font-semibold">{fcfa(priceOf(it))}</span>
            {special != null && special !== it.price && <span className="num text-ink-400 line-through">{fcfa(it.price)}</span>}
            {stock !== null && stock > 0 && <span className="badge-warn">{stock} restante{stock > 1 ? 's' : ''}</span>}
            {soldOut && <span className="badge-danger">Épuisé</span>}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {it.image_url && <img src={it.image_url} alt="" className="h-20 w-20 rounded-md object-cover sm:h-24 sm:w-24" />}
          {canOrder && !soldOut && stepper(it)}
        </div>
      </div>
    );
  }

  const cartPanel = (
    <div className="card">
      <div className="border-b border-ink-100 px-5 py-4"><h3 className="section-title">Votre commande</h3></div>
      {lines.length === 0 ? (
        <div className="px-5 py-8 text-center text-sm text-ink-500">
          <ShoppingBag className="mx-auto mb-2 h-5 w-5 text-ink-300" />
          Ajoutez des plats avec le bouton +.
        </div>
      ) : (
        <div className="px-5 py-4">
          <ul className="space-y-2.5 text-sm">
            {lines.map((l) => (
              <li key={l.it.id} className="flex justify-between gap-3">
                <span><span className="num font-medium">{l.q}×</span> {l.it.name}</span>
                <span className="num shrink-0">{fcfa(l.total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t border-ink-100 pt-4 text-sm">
            <div className="flex justify-between text-ink-500"><dt>Sous-total</dt><dd className="num">{fcfa(subtotal)}</dd></div>
            {fee > 0 && <div className="flex justify-between text-ink-500"><dt>Livraison</dt><dd className="num">{fcfa(fee)}</dd></div>}
            <div className="flex justify-between pt-1 text-base font-semibold"><dt>Total</dt><dd className="num">{fcfa(subtotal + fee)}</dd></div>
          </dl>
          {missing > 0 && <p className="mt-3 text-xs text-warn-700">Encore {fcfa(missing)} pour atteindre le minimum.</p>}
          <button onClick={() => setCheckout(true)} className="btn-primary mt-4 w-full">Commander</button>
        </div>
      )}
    </div>
  );

  return (
    <div className="grid gap-8 py-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0">
        {!canOrder && (
          <div className="mb-6 flex gap-3 rounded-lg border border-warn-600/30 bg-warn-50 p-4 text-sm text-warn-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {restaurant.status !== 'active' ? 'Ce restaurant n’est pas encore publié : les commandes sont désactivées.' : 'Le restaurant est fermé pour le moment. La carte reste consultable.'}
          </div>
        )}

        {visibleGroups.length > 1 && (
          <nav className="sticky top-16 z-20 -mx-4 mb-4 flex gap-1 overflow-x-auto border-b border-ink-100 bg-canvas/95 px-4 py-2 backdrop-blur sm:mx-0 sm:px-0" aria-label="Catégories">
            {daily.length > 0 && <a href="#menu-du-jour" className="btn-ghost btn-sm shrink-0">Menu du jour</a>}
            {visibleGroups.map((g) => <a key={g.id} href={`#cat-${g.id}`} className="btn-ghost btn-sm shrink-0">{g.name}</a>)}
          </nav>
        )}

        {dailyMenu && daily.length > 0 && (
          <section id="menu-du-jour" className="mb-8 scroll-mt-32 overflow-hidden rounded-xl border-2 border-mangue-400 bg-white">
            <div className="flex items-start gap-3 bg-mangue-400 px-5 py-4">
              <UtensilsCrossed className="mt-0.5 h-5 w-5 text-ink-900" />
              <div>
                <h2 className="text-lg font-bold text-ink-900">{dailyMenu.title || 'Menu du jour'}</h2>
                {dailyMenu.note && <p className="text-sm text-ink-800">{dailyMenu.note}</p>}
              </div>
            </div>
            {dailySlides.length > 0 && (
              <div className="px-3 pt-3 sm:px-4 sm:pt-4">
                <DishCarousel
                  slides={dailySlides}
                  label="Plats du jour en photo"
                  slideWidth="w-[64%] sm:w-[42%]"
                  action={canOrder ? (s) => {
                    const it = items.find((x) => x.id === s.id);
                    if (!it) return null;
                    return (cart[it.id] ?? 0) > 0
                      ? <div className="rounded-md ring-2 ring-white/80">{stepper(it)}</div>
                      : <button type="button" onClick={() => add(it, 1)} className="btn-primary h-9 w-9 shrink-0 rounded-full p-0 shadow-lg sm:w-auto sm:rounded-md sm:px-3" aria-label={`Ajouter ${it.name}`}><Plus className="h-4 w-4" /><span className="hidden sm:inline">Ajouter</span></button>;
                  } : undefined}
                />
              </div>
            )}
            <div className="divide-y divide-ink-100 px-5">{daily.map((it) => <div key={it.id}>{itemRow(it)}</div>)}</div>
          </section>
        )}

        {visibleGroups.length > 0 && (
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">La carte</h2>
            <div className="inline-flex rounded-md border border-ink-200 bg-white p-0.5" role="group" aria-label="Affichage de la carte">
              <button type="button" onClick={() => setView('carousel')} aria-pressed={view === 'carousel'}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-sm ${view === 'carousel' ? 'bg-ink-900 text-white' : 'text-ink-600'}`}>
                <GalleryHorizontal className="h-4 w-4" /><span className="hidden sm:inline">Photos</span>
              </button>
              <button type="button" onClick={() => setView('list')} aria-pressed={view === 'list'}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-sm ${view === 'list' ? 'bg-ink-900 text-white' : 'text-ink-600'}`}>
                <List className="h-4 w-4" /><span className="hidden sm:inline">Liste</span>
              </button>
            </div>
          </div>
        )}

        {visibleGroups.map((g) => (
          <section key={g.id} id={`cat-${g.id}`} className="mb-10 scroll-mt-32">
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <h3 className="text-xl font-bold">{g.name}</h3>
              <span className="num text-sm text-ink-400">{g.list.length} plat{g.list.length > 1 ? 's' : ''}</span>
            </div>
            {view === 'carousel' ? (
              <div className="-mx-4 sm:mx-0">
                <FocusCarousel label={`Catégorie ${g.name}`}>
                  {g.list.map((it) => <div key={it.id}>{dishCard(it)}</div>)}
                </FocusCarousel>
              </div>
            ) : (
              <div className="card divide-y divide-ink-100 px-5">{g.list.map((it) => <div key={it.id}>{itemRow(it)}</div>)}</div>
            )}
          </section>
        ))}
        {items.length === 0 && <p className="text-ink-500">La carte n’est pas encore disponible.</p>}
      </div>

      <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">{cartPanel}</aside>

      {count > 0 && !checkout && (
        <button onClick={() => setCheckout(true)} className="btn-primary fixed inset-x-4 bottom-4 z-40 h-12 justify-between px-5 shadow-lg shadow-ink-900/20 lg:hidden">
          <span className="num">{count} article{count > 1 ? 's' : ''}</span>
          <span>Commander</span>
          <span className="num">{fcfa(subtotal + fee)}</span>
        </button>
      )}

      {checkout && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/50 sm:items-center" onClick={() => setCheckout(false)} role="dialog" aria-modal="true" aria-labelledby="checkout-title">
          <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="max-h-[94vh] w-full max-w-md overflow-y-auto rounded-t-xl bg-white sm:rounded-xl">
            <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
              <h3 id="checkout-title" className="section-title">Finaliser la commande</h3>
              <button type="button" onClick={() => setCheckout(false)} className="icon-btn" aria-label="Fermer"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-4 px-5 py-5">
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Mode de retrait">
                {restaurant.accepts_delivery && (
                  <button type="button" role="radio" aria-checked={form.type === 'delivery'} onClick={() => setForm({ ...form, type: 'delivery' })}
                    className={`flex items-center justify-center gap-2 rounded-md border px-3 py-3 text-sm font-medium ${form.type === 'delivery' ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 text-ink-700'}`}>
                    <Bike className="h-4 w-4" />Livraison
                  </button>
                )}
                {restaurant.accepts_pickup && (
                  <button type="button" role="radio" aria-checked={form.type === 'pickup'} onClick={() => setForm({ ...form, type: 'pickup' })}
                    className={`flex items-center justify-center gap-2 rounded-md border px-3 py-3 text-sm font-medium ${form.type === 'pickup' ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 text-ink-700'}`}>
                    <ShoppingBag className="h-4 w-4" />À emporter
                  </button>
                )}
              </div>
              <div><label className="label" htmlFor="c-name">Votre nom</label>
                <input id="c-name" required className="input" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><label className="label" htmlFor="c-phone">Téléphone</label>
                <input id="c-phone" required type="tel" autoComplete="tel" className="input" placeholder="70 00 00 00" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                <p className="hint">Le restaurant et le livreur vous joignent sur ce numéro.</p></div>
              {form.type === 'delivery' && (
                <>
                  <div className={`rounded-md border p-4 ${pos ? 'border-ok-600/30 bg-ok-50' : 'border-ink-200'}`}>
                    {pos ? (
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-ok-600" />
                        <div className="min-w-0 flex-1 text-sm">
                          <p className="font-medium text-ok-700">Position partagée</p>
                          <p className="num text-ok-700/80">Précision d’environ {pos.accuracy} m</p>
                          <div className="mt-2 flex flex-wrap gap-3">
                            <a href={`https://www.google.com/maps/search/?api=1&query=${pos.lat},${pos.lng}`} target="_blank" className="font-medium text-ok-700 underline">Vérifier sur la carte</a>
                            <button type="button" onClick={locate} disabled={locating} className="font-medium text-ok-700 underline">{locating ? 'Localisation…' : 'Mettre à jour'}</button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3">
                        <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-piment-600" />
                        <div className="flex-1 text-sm">
                          <p className="font-medium">Partagez votre position</p>
                          <p className="text-ink-500">Le livreur arrive directement chez vous, sans chercher.</p>
                          <button type="button" onClick={locate} disabled={locating} className="btn-dark btn-sm mt-3">
                            {locating ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Localisation…</> : <><Crosshair className="h-3.5 w-3.5" />Utiliser ma position</>}
                          </button>
                        </div>
                      </div>
                    )}
                    {geoError && <p className="mt-3 text-xs text-warn-700">{geoError}</p>}
                  </div>
                  <div><label className="label" htmlFor="c-addr">{pos ? 'Repère pour le livreur' : 'Adresse de livraison'}</label>
                    <textarea id="c-addr" required={!pos} rows={2} className="input" placeholder={pos ? 'Facultatif : portail bleu, 2e étage…' : 'Quartier, rue, repère (derrière la pharmacie…)'} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
                </>
              )}
              <div><label className="label" htmlFor="c-note">Précision pour la cuisine</label>
                <input id="c-note" className="input" placeholder="Facultatif, par exemple sans piment" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>

              <div className="rounded-md bg-ink-50 p-4 text-sm">
                <div className="flex justify-between font-semibold"><span>Total à payer</span><span className="num">{fcfa(subtotal + fee)}</span></div>
                <p className="mt-1 text-ink-500">En espèces à la {form.type === 'delivery' ? 'livraison' : 'récupération'}.</p>
              </div>
              {error && <p className="flex gap-2 rounded-md bg-red-50 p-3 text-sm text-red-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>}
            </div>
            <div className="border-t border-ink-100 px-5 py-4">
              <button disabled={sending || locating} className="btn-primary btn-lg w-full">
                {locating ? <><Loader2 className="h-4 w-4 animate-spin" />Localisation…</> : sending ? <><Loader2 className="h-4 w-4 animate-spin" />Envoi en cours</> : 'Confirmer la commande'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
