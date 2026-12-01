'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle, ArrowLeft, Banknote, Bike, CheckCircle2, ChevronRight, Clock, Crosshair, Loader2, MapPin, Minus, Plus,
  Receipt, Search, ShoppingBag, Store, UserRound, UtensilsCrossed,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Logo } from '@/components/ui';
import { errMsg, fcfa, today } from '@/lib/utils';
import {
  GEO_ERRORS, getPosition, loadCustomer, loadOrders, rememberOrder, saveCustomer, type PastOrder, type Position,
} from '@/lib/customer';
import type { Category, DailyMenuItem, MenuItem, Restaurant } from '@/lib/types';

type Step = 1 | 2 | 3 | 4;
const STEPS: { n: Step; label: string; hash: string }[] = [
  { n: 1, label: 'Restaurant', hash: '' },
  { n: 2, label: 'Plats', hash: '#plats' },
  { n: 3, label: 'Livraison', hash: '#livraison' },
  { n: 4, label: 'Confirmer', hash: '#confirmer' },
];

export default function Commander() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);

  // Étape 1 : restaurants
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [withMenu, setWithMenu] = useState<Set<string>>(new Set());
  const [loadingList, setLoadingList] = useState(true);
  const [q, setQ] = useState('');
  const [pastOrders, setPastOrders] = useState<PastOrder[]>([]);

  // Étape 2 : carte du restaurant choisi
  const [resto, setResto] = useState<Restaurant | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [daily, setDaily] = useState<Map<string, DailyMenuItem>>(new Map());
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [cat, setCat] = useState<string>('all');
  const [cart, setCart] = useState<Record<string, number>>({});

  // Étape 3 : livraison
  const [mode, setMode] = useState<'delivery' | 'pickup'>('delivery');
  const [info, setInfo] = useState({ name: '', phone: '', address: '', note: '' });
  const [pos, setPos] = useState<Position | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  // Étape 4 : envoi
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  /* ───────── Navigation entre étapes (le bouton « retour » du téléphone fonctionne) ───────── */
  const goTo = useCallback((n: Step, push = true) => {
    setStep(n);
    setError('');
    if (push) window.history.pushState({ step: n }, '', window.location.pathname + window.location.search + STEPS[n - 1].hash);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => setStep((e.state?.step as Step) ?? 1);
    window.addEventListener('popstate', onPop);
    window.history.replaceState({ step: 1 }, '', window.location.pathname + window.location.search);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  /* ───────── Chargement initial ───────── */
  useEffect(() => {
    const c = loadCustomer();
    setInfo((i) => ({ ...i, name: c.name, phone: c.phone, address: c.address }));
    setPastOrders(loadOrders());
    const supabase = createClient();
    Promise.all([
      supabase.from('restaurants').select('*').eq('status', 'active').order('name'),
      supabase.from('daily_menus').select('restaurant_id').eq('menu_date', today()).eq('is_published', true),
    ]).then(([{ data: r }, { data: m }]) => {
      const list = (r ?? []) as Restaurant[];
      setRestaurants(list);
      setWithMenu(new Set((m ?? []).map((x: { restaurant_id: string }) => x.restaurant_id)));
      setLoadingList(false);
      // Lien direct vers un restaurant : /commander?r=nom-du-resto
      const slug = new URLSearchParams(window.location.search).get('r');
      const found = slug && list.find((x) => x.slug === slug);
      if (found && found.is_open) pick(found);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function pick(r: Restaurant) {
    if (resto?.id !== r.id) {
      setCart({});
      setCat('all');
      setMode(r.accepts_delivery ? 'delivery' : 'pickup');
    }
    setResto(r);
    goTo(2);
    setLoadingMenu(true);
    const supabase = createClient();
    const [{ data: c }, { data: it }, { data: menu }] = await Promise.all([
      supabase.from('menu_categories').select('*').eq('restaurant_id', r.id).order('position'),
      supabase.from('menu_items').select('*').eq('restaurant_id', r.id).order('name'),
      supabase.from('daily_menus').select('id').eq('restaurant_id', r.id).eq('menu_date', today()).eq('is_published', true).maybeSingle(),
    ]);
    let dm: DailyMenuItem[] = [];
    if (menu) {
      const { data } = await supabase.from('daily_menu_items').select('*').eq('daily_menu_id', (menu as { id: string }).id);
      dm = (data ?? []) as DailyMenuItem[];
    }
    setCats((c ?? []) as Category[]);
    setItems((it ?? []) as MenuItem[]);
    setDaily(new Map(dm.map((d) => [d.menu_item_id, d])));
    setLoadingMenu(false);
  }

  /* ───────── Panier ───────── */
  const priceOf = useCallback((it: MenuItem) => daily.get(it.id)?.special_price ?? it.price, [daily]);
  const stockOf = useCallback((it: MenuItem) => daily.get(it.id)?.quantity_available ?? null, [daily]);
  const soldOut = (it: MenuItem) => !it.is_available || stockOf(it) === 0;

  function add(it: MenuItem, delta: number) {
    setCart((c) => {
      let n = Math.max(0, (c[it.id] ?? 0) + delta);
      const s = stockOf(it);
      if (s !== null) n = Math.min(n, s);
      return { ...c, [it.id]: n };
    });
  }

  const lines = useMemo(() => Object.entries(cart).filter(([, n]) => n > 0).map(([id, n]) => {
    const it = items.find((x) => x.id === id)!;
    return it ? { it, n, total: priceOf(it) * n } : null;
  }).filter(Boolean) as { it: MenuItem; n: number; total: number }[], [cart, items, priceOf]);
  const count = lines.reduce((s, l) => s + l.n, 0);
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const fee = resto && mode === 'delivery' ? resto.delivery_fee : 0;
  const missing = resto ? Math.max(0, resto.min_order - subtotal) : 0;

  /* ───────── Position ───────── */
  async function locate(): Promise<Position | null> {
    setLocating(true);
    setGeoError('');
    try { const p = await getPosition(); setPos(p); return p; }
    catch (e) { setGeoError(GEO_ERRORS[(e as { code: number }).code] ?? GEO_ERRORS[2]); return null; }
    finally { setLocating(false); }
  }

  const deliveryReady = mode === 'pickup' || !!pos || info.address.trim().length > 3;
  const contactReady = info.name.trim().length > 1 && info.phone.replace(/\D/g, '').length >= 8;

  /* ───────── Envoi ───────── */
  async function confirm() {
    if (!resto) return;
    setSending(true);
    setError('');
    const { data, error } = await createClient().rpc('create_order', {
      p_restaurant_id: resto.id, p_customer_name: info.name, p_customer_phone: info.phone, p_order_type: mode,
      p_delivery_address: mode === 'delivery' ? info.address : '', p_note: info.note, p_payment_method: 'especes',
      p_items: lines.map((l) => ({ id: l.it.id, qty: l.n })),
      p_lat: mode === 'delivery' ? pos?.lat ?? null : null,
      p_lng: mode === 'delivery' ? pos?.lng ?? null : null,
      p_accuracy: mode === 'delivery' ? pos?.accuracy ?? null : null,
    });
    if (error) { setSending(false); setError(errMsg(error)); return; }
    saveCustomer({ name: info.name.trim(), phone: info.phone.trim(), address: info.address.trim() });
    // numéro de commande pour « Mes commandes »
    const { data: t } = await createClient().rpc('get_order_by_code', { p_code: data });
    rememberOrder({ code: String(data), number: (t as { order?: { order_number: number } } | null)?.order?.order_number ?? 0, restaurant: resto.name, total: subtotal + fee, date: new Date().toISOString() });
    router.push(`/commande/${data}`);
  }

  /* ───────── Rendu ───────── */
  const filtered = restaurants
    .filter((r) => !q || `${r.name} ${r.cuisine ?? ''} ${r.city}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(b.is_open) - Number(a.is_open) || Number(withMenu.has(b.id)) - Number(withMenu.has(a.id)));

  const dailyItems = items.filter((i) => daily.has(i.id));
  const shownItems = cat === 'all' ? items : cat === 'jour' ? dailyItems : items.filter((i) => (cat === 'autres' ? !i.category_id : i.category_id === cat));
  const catTabs = [
    ...(dailyItems.length ? [{ id: 'jour', name: 'Menu du jour' }] : []),
    { id: 'all', name: 'Tout' },
    ...cats.filter((c) => items.some((i) => i.category_id === c.id)).map((c) => ({ id: c.id, name: c.name })),
    ...(items.some((i) => !i.category_id) && cats.length ? [{ id: 'autres', name: 'Autres' }] : []),
  ];

  function itemRow(it: MenuItem) {
    const n = cart[it.id] ?? 0;
    const out = soldOut(it);
    const special = daily.get(it.id)?.special_price;
    const stock = stockOf(it);
    return (
      <li key={it.id} className={`flex gap-3 rounded-xl border bg-white p-3 ${n > 0 ? 'border-piment-300 ring-1 ring-piment-200' : 'border-ink-100'} ${out ? 'opacity-50' : ''}`}>
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-ink-900">
          {it.image_url ? <img src={it.image_url} alt="" className="h-full w-full object-cover" loading="lazy" />
            : <div className="pagne flex h-full items-center justify-center font-display text-2xl font-extrabold text-mangue-400">{it.name[0]}</div>}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="font-semibold leading-snug">{it.name}</p>
          {it.description && <p className="line-clamp-1 text-sm text-ink-500">{it.description}</p>}
          <div className="mt-auto flex items-end justify-between gap-2 pt-1.5">
            <div>
              <span className="num font-bold text-ink-900">{fcfa(priceOf(it))}</span>
              {special != null && special !== it.price && <span className="num ml-1.5 text-xs text-ink-400 line-through">{fcfa(it.price)}</span>}
              {out ? <p className="text-xs font-medium text-red-700">Épuisé</p>
                : stock !== null && <p className="text-xs text-warn-700">Plus que {stock}</p>}
            </div>
            {!out && (n === 0 ? (
              <button onClick={() => add(it, 1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-piment-600 text-white shadow-sm" aria-label={`Ajouter ${it.name}`}><Plus className="h-5 w-5" /></button>
            ) : (
              <div className="flex items-center gap-1 rounded-full bg-ink-900 p-0.5 text-white">
                <button onClick={() => add(it, -1)} className="flex h-8 w-8 items-center justify-center rounded-full" aria-label="Retirer un"><Minus className="h-4 w-4" /></button>
                <span className="num w-5 text-center text-sm font-bold">{n}</span>
                <button onClick={() => add(it, 1)} className="flex h-8 w-8 items-center justify-center rounded-full" aria-label="Ajouter un"><Plus className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>
      </li>
    );
  }

  return (
    <div className="min-h-screen bg-canvas pb-32">
      {/* En-tête : retour + étapes */}
      <header className="sticky top-0 z-30 bg-ink-900 text-white">
        <div className="pagne-band h-1" aria-hidden />
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          {step > 1 ? (
            <button onClick={() => window.history.back()} className="-ml-2 flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10" aria-label="Étape précédente"><ArrowLeft className="h-5 w-5" /></button>
          ) : <Logo dark />}
          <div className="min-w-0 flex-1">
            {step > 1 && resto && <p className="truncate text-xs text-ink-300">{resto.name}</p>}
            {step > 1 && <p className="font-display text-lg font-bold leading-tight">{STEPS[step - 1].label === 'Plats' ? 'Choisissez vos plats' : STEPS[step - 1].label === 'Livraison' ? 'Livraison ou à emporter' : 'Vérifiez et confirmez'}</p>}
          </div>
        </div>
        <ol className="mx-auto grid max-w-2xl grid-cols-4 gap-1.5 px-4 pb-3" aria-label="Étapes de la commande">
          {STEPS.map((s) => (
            <li key={s.n} aria-current={s.n === step ? 'step' : undefined}>
              <span className={`block h-1 rounded-full ${s.n <= step ? 'bg-mangue-400' : 'bg-white/15'}`} />
              <span className={`mt-1 block text-[11px] ${s.n === step ? 'font-semibold text-white' : 'text-ink-300'}`}>{s.n}. {s.label}</span>
            </li>
          ))}
        </ol>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-5">
        {/* ═════════ 1. Restaurant ═════════ */}
        {step === 1 && (
          <>
            <h1 className="font-display text-3xl font-extrabold leading-tight">Où voulez-vous manger aujourd’hui&nbsp;?</h1>

            {pastOrders.length > 0 && (
              <section className="mt-5">
                <h2 className="mb-2 text-sm font-semibold text-ink-600">Mes commandes</h2>
                <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
                  {pastOrders.slice(0, 5).map((o) => (
                    <Link key={o.code} href={`/commande/${o.code}`} className="flex shrink-0 items-center gap-2 rounded-full border border-ink-200 bg-white py-1.5 pl-2 pr-3 text-sm">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-piment-50 text-piment-600"><Receipt className="h-3.5 w-3.5" /></span>
                      <span className="font-medium">{o.restaurant}</span>
                      {o.number > 0 && <span className="num text-ink-400">n° {o.number}</span>}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <label className="relative mt-5 block">
              <span className="sr-only">Rechercher un restaurant</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Restaurant, cuisine, ville" className="input h-12 rounded-xl pl-11 text-base" />
            </label>

            {loadingList ? (
              <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-ink-300" /></div>
            ) : filtered.length === 0 ? (
              <p className="py-12 text-center text-ink-500">Aucun restaurant ne correspond.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {filtered.map((r) => (
                  <li key={r.id}>
                    <button onClick={() => r.is_open && pick(r)} disabled={!r.is_open}
                      className="flex w-full items-center gap-3 rounded-2xl border border-ink-100 bg-white p-3 text-left shadow-sm transition active:scale-[0.99] disabled:opacity-55">
                      <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-ink-900">
                        {r.cover_url || r.logo_url
                          ? <img src={(r.cover_url || r.logo_url)!} alt="" className="h-full w-full object-cover" />
                          : <span className="pagne flex h-full items-center justify-center font-display text-3xl font-extrabold text-mangue-400">{r.name[0]}</span>}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[17px] font-semibold">{r.name}</span>
                        <span className="block truncate text-sm text-ink-500">{[r.cuisine, r.city].filter(Boolean).join(', ')}</span>
                        <span className="mt-1.5 flex flex-wrap gap-1.5">
                          {!r.is_open && <span className="badge-neutral"><Clock className="h-3 w-3" />Fermé</span>}
                          {r.is_open && withMenu.has(r.id) && <span className="badge bg-mangue-400 font-semibold text-ink-900 ring-mangue-500"><UtensilsCrossed className="h-3 w-3" />Menu du jour</span>}
                          {r.is_open && r.accepts_delivery && <span className="badge-neutral"><Bike className="h-3 w-3" />{r.delivery_fee ? fcfa(r.delivery_fee) : 'Livraison offerte'}</span>}
                        </span>
                      </span>
                      {r.is_open && <ChevronRight className="h-5 w-5 shrink-0 text-ink-300" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {/* ═════════ 2. Plats ═════════ */}
        {step === 2 && resto && (
          <>
            {loadingMenu ? (
              <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-ink-300" /></div>
            ) : items.length === 0 ? (
              <p className="py-12 text-center text-ink-500">Ce restaurant n’a pas encore mis sa carte en ligne.</p>
            ) : (
              <>
                <nav className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1" aria-label="Catégories">
                  {catTabs.map((c) => (
                    <button key={c.id} onClick={() => setCat(c.id)} aria-pressed={cat === c.id}
                      className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${cat === c.id ? (c.id === 'jour' ? 'bg-mangue-400 text-ink-900' : 'bg-ink-900 text-white') : 'border border-ink-200 bg-white text-ink-700'}`}>
                      {c.name}
                    </button>
                  ))}
                </nav>
                {cat === 'all' && dailyItems.length > 0 && (
                  <section className="mt-3">
                    <h2 className="mb-2 flex items-center gap-2 font-display text-lg font-bold"><span className="h-2.5 w-2.5 rounded-full bg-mangue-500" />Menu du jour</h2>
                    <ul className="space-y-2.5">{dailyItems.map(itemRow)}</ul>
                    {items.some((i) => !daily.has(i.id)) && <h2 className="mb-2 mt-6 font-display text-lg font-bold">La carte</h2>}
                  </section>
                )}
                <ul className="mt-3 space-y-2.5">{(cat === 'all' ? items.filter((i) => !daily.has(i.id)) : shownItems).map(itemRow)}</ul>
              </>
            )}
          </>
        )}

        {/* ═════════ 3. Livraison ═════════ */}
        {step === 3 && resto && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Mode de retrait">
              {resto.accepts_delivery && (
                <button role="radio" aria-checked={mode === 'delivery'} onClick={() => setMode('delivery')}
                  className={`rounded-2xl border-2 p-4 text-left transition ${mode === 'delivery' ? 'border-piment-600 bg-piment-50' : 'border-ink-100 bg-white'}`}>
                  <Bike className={`h-7 w-7 ${mode === 'delivery' ? 'text-piment-600' : 'text-ink-400'}`} />
                  <p className="mt-2 font-semibold">Livraison</p>
                  <p className="text-sm text-ink-500">{resto.delivery_fee ? fcfa(resto.delivery_fee) : 'Offerte'}</p>
                </button>
              )}
              {resto.accepts_pickup && (
                <button role="radio" aria-checked={mode === 'pickup'} onClick={() => setMode('pickup')}
                  className={`rounded-2xl border-2 p-4 text-left transition ${mode === 'pickup' ? 'border-piment-600 bg-piment-50' : 'border-ink-100 bg-white'}`}>
                  <ShoppingBag className={`h-7 w-7 ${mode === 'pickup' ? 'text-piment-600' : 'text-ink-400'}`} />
                  <p className="mt-2 font-semibold">À emporter</p>
                  <p className="text-sm text-ink-500">Gratuit</p>
                </button>
              )}
            </div>

            {mode === 'delivery' ? (
              <section className="space-y-3 rounded-2xl border border-ink-100 bg-white p-4">
                <h2 className="font-semibold">Où vous livrer&nbsp;?</h2>
                {pos ? (
                  <div className="flex items-start gap-3 rounded-xl bg-ok-50 p-3 text-sm">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-ok-600" />
                    <div className="flex-1">
                      <p className="font-medium text-ok-700">Position partagée</p>
                      <p className="num text-ok-700/80">Précision d’environ {pos.accuracy} m</p>
                    </div>
                    <button onClick={locate} className="text-sm font-medium text-ok-700 underline">{locating ? '…' : 'Actualiser'}</button>
                  </div>
                ) : (
                  <button onClick={locate} disabled={locating} className="btn-dark btn-lg w-full">
                    {locating ? <><Loader2 className="h-5 w-5 animate-spin" />Localisation…</> : <><Crosshair className="h-5 w-5" />Utiliser ma position</>}
                  </button>
                )}
                {geoError && <p className="text-sm text-warn-700">{geoError}</p>}
                <div>
                  <label className="label" htmlFor="addr">{pos ? 'Repère pour le livreur (facultatif)' : 'Ou écrivez votre adresse'}</label>
                  <textarea id="addr" rows={2} className="input text-base" placeholder="Quartier, rue, repère (derrière la pharmacie…)"
                    value={info.address} onChange={(e) => setInfo({ ...info, address: e.target.value })} />
                </div>
              </section>
            ) : (
              <section className="flex gap-3 rounded-2xl border border-ink-100 bg-white p-4 text-sm">
                <Store className="mt-0.5 h-5 w-5 shrink-0 text-ink-400" />
                <div><p className="font-semibold">À récupérer chez {resto.name}</p><p className="text-ink-500">{[resto.address, resto.city].filter(Boolean).join(', ')}</p></div>
              </section>
            )}

            <section className="space-y-3 rounded-2xl border border-ink-100 bg-white p-4">
              <h2 className="font-semibold">Vos coordonnées</h2>
              <div><label className="label" htmlFor="nm">Votre nom</label>
                <input id="nm" autoComplete="name" className="input h-12 text-base" value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} /></div>
              <div><label className="label" htmlFor="ph">Téléphone</label>
                <input id="ph" type="tel" inputMode="tel" autoComplete="tel" placeholder="70 00 00 00" className="input h-12 text-base" value={info.phone} onChange={(e) => setInfo({ ...info, phone: e.target.value })} />
                <p className="hint">Le restaurant et le livreur vous appellent sur ce numéro.</p></div>
              <div><label className="label" htmlFor="nt">Précision pour la cuisine</label>
                <input id="nt" className="input h-12 text-base" placeholder="Facultatif, par exemple sans piment" value={info.note} onChange={(e) => setInfo({ ...info, note: e.target.value })} /></div>
            </section>
          </div>
        )}

        {/* ═════════ 4. Confirmer ═════════ */}
        {step === 4 && resto && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-ink-100 bg-white p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Votre commande</h2>
                <button onClick={() => goTo(2)} className="text-sm font-medium text-piment-600">Modifier</button>
              </div>
              <ul className="mt-3 space-y-2 text-sm">
                {lines.map((l) => (
                  <li key={l.it.id} className="flex justify-between gap-3"><span><span className="num font-semibold">{l.n}×</span> {l.it.name}</span><span className="num">{fcfa(l.total)}</span></li>
                ))}
              </ul>
              <dl className="mt-3 space-y-1.5 border-t border-ink-100 pt-3 text-sm">
                <div className="flex justify-between text-ink-500"><dt>Sous-total</dt><dd className="num">{fcfa(subtotal)}</dd></div>
                {mode === 'delivery' && <div className="flex justify-between text-ink-500"><dt>Livraison</dt><dd className="num">{fee ? fcfa(fee) : 'Offerte'}</dd></div>}
                <div className="flex justify-between pt-1 text-lg font-bold"><dt>Total</dt><dd className="num">{fcfa(subtotal + fee)}</dd></div>
              </dl>
            </section>

            <section className="space-y-3 rounded-2xl border border-ink-100 bg-white p-4 text-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">{mode === 'delivery' ? 'Livraison' : 'À emporter'}</h2>
                <button onClick={() => goTo(3)} className="text-sm font-medium text-piment-600">Modifier</button>
              </div>
              <p className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                {mode === 'delivery'
                  ? <span>{pos ? `Position GPS (± ${pos.accuracy} m)` : ''}{pos && info.address ? ', ' : ''}{info.address}</span>
                  : <span>{[resto.address, resto.city].filter(Boolean).join(', ')}</span>}
              </p>
              <p className="flex gap-2"><UserRound className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" /><span>{info.name}, <span className="num">{info.phone}</span></span></p>
              <p className="flex gap-2"><Banknote className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />Paiement en espèces à la {mode === 'delivery' ? 'livraison' : 'récupération'}</p>
            </section>

            {error && <p className="flex gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>}
          </div>
        )}
      </main>

      {/* Barre d'action en bas */}
      {step > 1 && resto && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
          <div className="mx-auto max-w-2xl px-4 py-3">
            {step === 2 && missing > 0 && count > 0 && <p className="mb-2 text-center text-xs text-warn-700">Encore {fcfa(missing)} pour atteindre le minimum de commande</p>}
            {step === 2 && (
              <button disabled={count === 0 || missing > 0} onClick={() => goTo(3)} className="btn-primary h-14 w-full justify-between rounded-xl px-5 text-base">
                <span className="num flex h-7 min-w-[1.75rem] items-center justify-center rounded-full bg-white/20 px-2 text-sm">{count}</span>
                <span>{count === 0 ? 'Choisissez au moins un plat' : 'Continuer'}</span>
                <span className="num">{fcfa(subtotal)}</span>
              </button>
            )}
            {step === 3 && (
              <button disabled={!deliveryReady || !contactReady} onClick={() => goTo(4)} className="btn-primary h-14 w-full rounded-xl text-base">
                {!deliveryReady ? 'Indiquez où vous livrer' : !contactReady ? 'Indiquez votre nom et téléphone' : 'Voir le récapitulatif'}
              </button>
            )}
            {step === 4 && (
              <button disabled={sending} onClick={confirm} className="btn-primary h-14 w-full justify-between rounded-xl px-5 text-base">
                <span>{sending ? 'Envoi…' : 'Confirmer la commande'}</span>
                {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <span className="num">{fcfa(subtotal + fee)}</span>}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
