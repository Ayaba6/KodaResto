'use client';

import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Camera, ImagePlus, Loader2, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import PhotoTips from '@/components/PhotoTips';
import { createClient } from '@/lib/supabase/client';
import { useRestaurant } from '@/components/RestaurantContext';
import { EmptyState, PageHeader } from '@/components/ui';
import { uploadImage } from '@/lib/upload';
import { errMsg, fcfa } from '@/lib/utils';
import type { Category, MenuItem } from '@/lib/types';

const EMPTY = { id: '', name: '', description: '', price: '', category_id: '', image_url: '' };

export default function Carte() {
  const { restaurant } = useRestaurant();
  const [cats, setCats] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [newCat, setNewCat] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [quick, setQuick] = useState<string | null>(null);

  // Lien « Ajouter les photos manquantes » depuis la vue d'ensemble
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('photos') === 'manquantes') setOnlyMissing(true);
  }, []);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [{ data: c }, { data: i }] = await Promise.all([
      supabase.from('menu_categories').select('*').eq('restaurant_id', restaurant.id).order('position'),
      supabase.from('menu_items').select('*').eq('restaurant_id', restaurant.id).order('name'),
    ]);
    setCats((c ?? []) as Category[]);
    setItems((i ?? []) as MenuItem[]);
  }, [restaurant.id]);
  useEffect(() => { load(); }, [load]);

  async function addCat(e: React.FormEvent) {
    e.preventDefault();
    if (!newCat.trim()) return;
    await createClient().from('menu_categories').insert({ restaurant_id: restaurant.id, name: newCat.trim(), position: cats.length });
    setNewCat('');
    load();
  }
  async function delCat(c: Category) {
    if (!confirm(`Supprimer la catégorie « ${c.name} » ? Ses plats seront rangés dans « Sans catégorie ».`)) return;
    await createClient().from('menu_categories').delete().eq('id', c.id);
    load();
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const values = {
      restaurant_id: restaurant.id, name: form.name.trim(), description: form.description.trim() || null,
      price: parseInt(form.price, 10) || 0, category_id: form.category_id || null, image_url: form.image_url || null,
    };
    const supabase = createClient();
    const { error } = form.id ? await supabase.from('menu_items').update(values).eq('id', form.id) : await supabase.from('menu_items').insert(values);
    setSaving(false);
    if (error) { alert(errMsg(error)); return; }
    setOpen(false); setForm(EMPTY); load();
  }
  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try { const url = await uploadImage(restaurant.id, file); setForm((f) => ({ ...f, image_url: url })); }
    catch (err) { alert(errMsg(err)); }
    setUploading(false);
  }
  /** Ajout rapide d'une photo directement depuis la liste, sans ouvrir la fiche du plat. */
  async function quickPhoto(it: MenuItem, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setQuick(it.id);
    try {
      const url = await uploadImage(restaurant.id, file);
      const { error } = await createClient().from('menu_items').update({ image_url: url }).eq('id', it.id);
      if (error) throw error;
      setItems((l) => l.map((x) => (x.id === it.id ? { ...x, image_url: url } : x)));
    } catch (err) { alert(errMsg(err)); }
    setQuick(null);
  }

  async function toggle(it: MenuItem) {
    setItems((l) => l.map((x) => (x.id === it.id ? { ...x, is_available: !x.is_available } : x)));
    await createClient().from('menu_items').update({ is_available: !it.is_available }).eq('id', it.id);
  }
  async function remove(it: MenuItem) {
    if (!confirm(`Supprimer « ${it.name} » de la carte ?`)) return;
    await createClient().from('menu_items').delete().eq('id', it.id);
    load();
  }
  const edit = (it: MenuItem) => { setForm({ id: it.id, name: it.name, description: it.description ?? '', price: String(it.price), category_id: it.category_id ?? '', image_url: it.image_url ?? '' }); setOpen(true); };

  const shown = onlyMissing ? items.filter((i) => !i.image_url) : items;
  const missing = items.filter((i) => !i.image_url).length;
  const groups = [...cats.map((c) => ({ key: c.id, name: c.name, list: shown.filter((i) => i.category_id === c.id) })),
    { key: 'none', name: 'Sans catégorie', list: shown.filter((i) => !i.category_id) }].filter((g) => g.list.length);

  return (
    <>
      <PageHeader title="Carte" description="Vos plats, leurs prix et leur disponibilité. Un plat épuisé reste visible mais ne peut plus être commandé."
        actions={<button onClick={() => { setForm(EMPTY); setOpen(true); }} className="btn-primary"><Plus className="h-4 w-4" />Ajouter un plat</button>} />

      <section className="card-pad mb-6">
        <h2 className="section-title flex items-center gap-2"><Tag className="h-4 w-4 text-ink-400" />Catégories</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {cats.map((c) => (
            <span key={c.id} className="inline-flex items-center gap-1 rounded-full border border-ink-200 bg-white py-1 pl-3 pr-1 text-sm">
              {c.name}
              <button onClick={() => delCat(c)} className="flex h-5 w-5 items-center justify-center rounded-full text-ink-400 hover:bg-red-50 hover:text-red-700" aria-label={`Supprimer ${c.name}`}><X className="h-3 w-3" /></button>
            </span>
          ))}
          <form onSubmit={addCat} className="flex gap-2">
            <input className="input h-8 w-48 py-1" placeholder="Entrées, Plats, Boissons…" value={newCat} onChange={(e) => setNewCat(e.target.value)} aria-label="Nouvelle catégorie" />
            <button className="btn-outline btn-sm">Ajouter</button>
          </form>
        </div>
      </section>

      {items.length > 0 && missing > 0 && (
        <section className="mb-6 space-y-3 rounded-lg border border-mangue-400 bg-mangue-50 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex gap-3">
              <Camera className="mt-0.5 h-5 w-5 shrink-0 text-mangue-700" />
              <div>
                <p className="font-medium">{missing} plat{missing > 1 ? 's' : ''} sans photo</p>
                <p className="text-sm text-ink-600">Sur votre page, un plat avec photo attire bien plus l’œil. Touchez l’icône appareil photo d’un plat pour en ajouter une.</p>
              </div>
            </div>
            <button onClick={() => setOnlyMissing(!onlyMissing)} className={onlyMissing ? 'btn-dark btn-sm' : 'btn-outline btn-sm'}>
              {onlyMissing ? 'Afficher tous les plats' : 'Voir seulement ceux sans photo'}
            </button>
          </div>
          <PhotoTips />
        </section>
      )}
      {items.length > 0 && missing === 0 && onlyMissing && (
        <p className="mb-6 rounded-lg bg-ok-50 px-4 py-3 text-sm text-ok-700">Tous vos plats ont une photo. Bravo !</p>
      )}

      {items.length === 0 ? (
        <EmptyState icon={BookOpen} title="Votre carte est vide" text="Ajoutez vos plats avec leur prix. Vous pourrez ensuite composer le menu du jour."
          action={<button onClick={() => { setForm(EMPTY); setOpen(true); }} className="btn-primary"><Plus className="h-4 w-4" />Ajouter un plat</button>} />
      ) : groups.map((g) => (
        <section key={g.key} className="mb-6">
          <h2 className="mb-2 text-sm font-semibold text-ink-600">{g.name} <span className="num font-normal text-ink-400">({g.list.length})</span></h2>
          <div className="card divide-y divide-ink-100">
            {g.list.map((it) => (
              <div key={it.id} className="flex items-center gap-4 px-4 py-3">
                {it.image_url ? <img src={it.image_url} alt="" className="h-12 w-12 shrink-0 rounded-md object-cover" />
                  : (
                    <label className="flex h-12 w-12 shrink-0 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-mangue-500 bg-mangue-50 text-mangue-700 hover:bg-mangue-100" title="Ajouter une photo">
                      {quick === it.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                      <span className="sr-only">Ajouter une photo pour {it.name}</span>
                      <input type="file" accept="image/*" className="sr-only" disabled={quick === it.id} onChange={(e) => quickPhoto(it, e)} />
                    </label>
                  )}
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-medium ${it.is_available ? '' : 'text-ink-400'}`}>{it.name}</p>
                  {it.description && <p className="truncate text-sm text-ink-500">{it.description}</p>}
                </div>
                <p className="num hidden w-28 text-right font-medium sm:block">{fcfa(it.price)}</p>
                <button role="switch" aria-checked={it.is_available} onClick={() => toggle(it)} className="flex items-center gap-2 text-xs text-ink-500" aria-label="Disponibilité">
                  <span className={`relative h-5 w-9 rounded-full transition-colors ${it.is_available ? 'bg-ok-600' : 'bg-ink-200'}`}>
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${it.is_available ? 'left-[18px]' : 'left-0.5'}`} />
                  </span>
                  <span className="hidden w-16 text-left md:inline">{it.is_available ? 'Disponible' : 'Épuisé'}</span>
                </button>
                <div className="flex">
                  <button onClick={() => edit(it)} className="icon-btn" aria-label={`Modifier ${it.name}`}><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => remove(it)} className="icon-btn hover:text-red-700" aria-label={`Supprimer ${it.name}`}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4" onClick={() => setOpen(false)} role="dialog" aria-modal="true">
          <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-xl bg-white">
            <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
              <h3 className="section-title">{form.id ? 'Modifier le plat' : 'Nouveau plat'}</h3>
              <button type="button" onClick={() => setOpen(false)} className="icon-btn" aria-label="Fermer"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid gap-4 px-5 py-5 sm:grid-cols-[120px_1fr]">
              <label className="flex h-[120px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-md border border-dashed border-ink-200 bg-ink-50 text-center text-xs text-ink-500 hover:border-ink-400">
                {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : form.image_url ? <img src={form.image_url} alt="" className="h-full w-full object-cover" /> : <><ImagePlus className="mb-1 h-5 w-5" />Ajouter une photo</>}
                <input type="file" accept="image/*" onChange={onFile} className="sr-only" />
              </label>
              <div className="space-y-4">
                <div><label className="label" htmlFor="m-name">Nom du plat</label><input id="m-name" required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label" htmlFor="m-price">Prix (FCFA)</label><input id="m-price" required type="number" min={0} step={25} className="input num" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
                  <div><label className="label" htmlFor="m-cat">Catégorie</label>
                    <select id="m-cat" className="input" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                      <option value="">Aucune</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select></div>
                </div>
              </div>
              <div className="sm:col-span-2"><label className="label" htmlFor="m-desc">Description</label>
                <textarea id="m-desc" rows={2} className="input" placeholder="Ingrédients, accompagnement…" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            </div>
            <div className="flex justify-end gap-2 border-t border-ink-100 px-5 py-4">
              <button type="button" onClick={() => setOpen(false)} className="btn-ghost">Annuler</button>
              <button disabled={saving || uploading} className="btn-primary">{saving ? 'Enregistrement…' : form.id ? 'Enregistrer' : 'Ajouter à la carte'}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
