'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CheckCircle2, Copy, History, MessageCircle, Send } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useRestaurant } from '@/components/RestaurantContext';
import { EmptyState, PageHeader } from '@/components/ui';
import { errMsg, fcfa, siteUrl, today } from '@/lib/utils';
import type { DailyMenu, DailyMenuItem, MenuItem } from '@/lib/types';

type Sel = { checked: boolean; price: string; qty: string };

export default function MenuDuJour() {
  const { restaurant } = useRestaurant();
  const [date, setDate] = useState(today());
  const [items, setItems] = useState<MenuItem[]>([]);
  const [menu, setMenu] = useState<DailyMenu | null>(null);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [sel, setSel] = useState<Record<string, Sel>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err' | 'info'; text: string } | null>(null);

  const fill = (rows: DailyMenuItem[]) => {
    const s: Record<string, Sel> = {};
    rows.forEach((r) => { s[r.menu_item_id] = { checked: true, price: r.special_price?.toString() ?? '', qty: r.quantity_available?.toString() ?? '' }; });
    setSel(s);
  };

  const load = useCallback(async () => {
    const supabase = createClient();
    setMsg(null);
    const { data: it } = await supabase.from('menu_items').select('*').eq('restaurant_id', restaurant.id).order('name');
    setItems((it ?? []) as MenuItem[]);
    const { data: m } = await supabase.from('daily_menus').select('*').eq('restaurant_id', restaurant.id).eq('menu_date', date).maybeSingle();
    setMenu((m ?? null) as DailyMenu | null);
    setTitle(m?.title ?? ''); setNote(m?.note ?? '');
    if (m) { const { data: rows } = await supabase.from('daily_menu_items').select('*').eq('daily_menu_id', m.id); fill((rows ?? []) as DailyMenuItem[]); }
    else setSel({});
  }, [restaurant.id, date]);
  useEffect(() => { load(); }, [load]);

  async function copyLast() {
    const supabase = createClient();
    const { data: last } = await supabase.from('daily_menus').select('*').eq('restaurant_id', restaurant.id).lt('menu_date', date).order('menu_date', { ascending: false }).limit(1).maybeSingle();
    if (!last) { setMsg({ tone: 'info', text: 'Aucun menu précédent à reprendre.' }); return; }
    const { data: rows } = await supabase.from('daily_menu_items').select('*').eq('daily_menu_id', last.id);
    setTitle(last.title ?? ''); setNote(last.note ?? ''); fill((rows ?? []) as DailyMenuItem[]);
    setMsg({ tone: 'info', text: `Menu du ${new Date(last.menu_date).toLocaleDateString('fr-FR')} repris. Vérifiez puis publiez.` });
  }

  async function save(publish: boolean) {
    const chosen = Object.entries(sel).filter(([, v]) => v.checked);
    if (publish && chosen.length === 0) { setMsg({ tone: 'err', text: 'Cochez au moins un plat avant de publier.' }); return; }
    setSaving(true);
    try {
      const supabase = createClient();
      const { data: m, error } = await supabase.from('daily_menus')
        .upsert({ restaurant_id: restaurant.id, menu_date: date, title: title || null, note: note || null, is_published: publish }, { onConflict: 'restaurant_id,menu_date' })
        .select().single();
      if (error) throw error;
      const { error: e1 } = await supabase.from('daily_menu_items').delete().eq('daily_menu_id', m.id);
      if (e1) throw e1;
      if (chosen.length) {
        const { error: e2 } = await supabase.from('daily_menu_items').insert(chosen.map(([id, v]) => ({
          daily_menu_id: m.id, menu_item_id: id,
          special_price: v.price === '' ? null : parseInt(v.price, 10), quantity_available: v.qty === '' ? null : parseInt(v.qty, 10),
        })));
        if (e2) throw e2;
      }
      setMenu(m as DailyMenu);
      setMsg(publish ? { tone: 'ok', text: 'Menu publié : il est visible sur votre page et dans l’annuaire.' } : { tone: 'info', text: 'Brouillon enregistré. Il n’est pas visible par les clients.' });
    } catch (e) { setMsg({ tone: 'err', text: errMsg(e) }); }
    setSaving(false);
  }

  const set = (id: string, patch: Partial<Sel>) => setSel((s) => ({ ...s, [id]: { ...(s[id] ?? { checked: false, price: '', qty: '' }), ...patch } }));
  const chosenItems = items.filter((i) => sel[i.id]?.checked);
  const priceFor = (i: MenuItem) => (sel[i.id]?.price ? parseInt(sel[i.id].price, 10) : i.price);
  const url = `${siteUrl()}/r/${restaurant.slug}`;
  const shareText = [
    `*${title || 'Menu du jour'}* chez ${restaurant.name}`,
    new Date(date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
    '',
    ...chosenItems.map((i) => `• ${i.name} : ${fcfa(priceFor(i))}`),
    note ? `\n${note}` : '',
    '',
    `Commandez ici : ${url}`,
  ].join('\n');

  const tones = { ok: 'bg-ok-50 text-ok-700', err: 'bg-red-50 text-red-800', info: 'bg-ink-50 text-ink-700' };

  return (
    <>
      <PageHeader title="Menu du jour"
        description={menu?.is_published
          ? <span className="inline-flex items-center gap-1.5 text-ok-700"><CheckCircle2 className="h-4 w-4" />Publié et visible par les clients</span>
          : 'Choisissez les plats du jour, ajustez le prix et le nombre de portions, puis publiez.'}
        actions={<>
          <input type="date" className="input h-10 w-auto" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date du menu" />
          <button onClick={copyLast} className="btn-outline"><History className="h-4 w-4" />Reprendre le dernier</button>
        </>} />

      {items.length === 0 ? (
        <EmptyState icon={BookOpen} title="Ajoutez d’abord des plats à votre carte" text="Le menu du jour se compose à partir des plats de votre carte."
          action={<Link href="/dashboard/menu" className="btn-primary">Ouvrir la carte</Link>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="card">
            <div className="grid gap-4 border-b border-ink-100 p-5 sm:grid-cols-2">
              <div><label className="label" htmlFor="t">Titre</label><input id="t" className="input" placeholder="Menu du jour" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
              <div><label className="label" htmlFor="n">Message aux clients</label><input id="n" className="input" placeholder="Servi de 11 h à 15 h" value={note} onChange={(e) => setNote(e.target.value)} /></div>
            </div>
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead><tr><th>Plat</th><th className="w-36">Prix du jour</th><th className="w-32">Portions</th></tr></thead>
                <tbody>
                  {items.map((it) => {
                    const s = sel[it.id];
                    return (
                      <tr key={it.id} className={s?.checked ? 'bg-piment-50/40' : ''}>
                        <td>
                          <label className="flex cursor-pointer items-center gap-3">
                            <input type="checkbox" className="h-4 w-4 accent-piment-600" checked={!!s?.checked} onChange={(e) => set(it.id, { checked: e.target.checked })} />
                            <span><span className="font-medium">{it.name}</span>{!it.image_url && <span className="badge-warn ml-2 align-middle">Sans photo</span>}<span className="num block text-xs text-ink-400">Carte : {fcfa(it.price)}</span></span>
                          </label>
                        </td>
                        <td><input type="number" min={0} disabled={!s?.checked} className="input num h-9 py-1" placeholder={String(it.price)} value={s?.price ?? ''} onChange={(e) => set(it.id, { price: e.target.value })} aria-label={`Prix du jour ${it.name}`} /></td>
                        <td><input type="number" min={0} disabled={!s?.checked} className="input num h-9 py-1" placeholder="Illimité" value={s?.qty ?? ''} onChange={(e) => set(it.id, { qty: e.target.value })} aria-label={`Portions ${it.name}`} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 p-4">
              <p className="text-xs text-ink-400">Prix vide : prix de la carte. Portions vides : sans limite.</p>
              <div className="flex gap-2">
                <button disabled={saving} onClick={() => save(false)} className="btn-outline">Enregistrer le brouillon</button>
                <button disabled={saving} onClick={() => save(true)} className="btn-primary"><Send className="h-4 w-4" />Publier</button>
              </div>
            </div>
            {msg && <p className={`mx-4 mb-4 rounded-md px-3 py-2 text-sm ${tones[msg.tone]}`}>{msg.text}</p>}
          </div>

          <aside className="card h-fit">
            <div className="border-b border-ink-100 px-5 py-4">
              <h2 className="section-title">Partager sur WhatsApp</h2>
              <p className="mt-0.5 text-sm text-ink-500">Aperçu du message envoyé à vos clients.</p>
            </div>
            <div className="p-5">
              <div className="rounded-lg rounded-tl-none bg-[#E7F8DC] p-3 text-sm leading-relaxed text-ink-900">
                <p className="whitespace-pre-wrap">{shareText.replace(/\*/g, '')}</p>
              </div>
              <div className="mt-4 grid gap-2">
                <a target="_blank" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} className="btn-success"><MessageCircle className="h-4 w-4" />Envoyer sur WhatsApp</a>
                <button onClick={() => navigator.clipboard.writeText(shareText).then(() => setMsg({ tone: 'ok', text: 'Message copié.' }))} className="btn-outline"><Copy className="h-4 w-4" />Copier le message</button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
