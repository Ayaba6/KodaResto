'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, ImagePlus, Loader2 } from 'lucide-react';
import PhotoTips from '@/components/PhotoTips';
import { createClient } from '@/lib/supabase/client';
import { useRestaurant } from '@/components/RestaurantContext';
import { PageHeader } from '@/components/ui';
import { uploadImage } from '@/lib/upload';
import { errMsg } from '@/lib/utils';

function Section({ id, title, description, children }: { id?: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-20 gap-6 border-b border-ink-100 py-8 first:pt-0 last:border-0 lg:grid-cols-[260px_1fr]">
      <div><h2 className="section-title">{title}</h2><p className="mt-1 text-sm text-ink-500">{description}</p></div>
      <div className="card-pad">{children}</div>
    </section>
  );
}

export default function Parametres() {
  const { restaurant } = useRestaurant();
  const router = useRouter();
  const [f, setF] = useState({
    name: restaurant.name, description: restaurant.description ?? '', cuisine: restaurant.cuisine ?? '',
    city: restaurant.city, address: restaurant.address ?? '', phone: restaurant.phone ?? '', whatsapp: restaurant.whatsapp ?? '',
    opening_hours: restaurant.opening_hours ?? '', delivery_fee: String(restaurant.delivery_fee), min_order: String(restaurant.min_order),
    accepts_delivery: restaurant.accepts_delivery, accepts_pickup: restaurant.accepts_pickup, is_open: restaurant.is_open,
    logo_url: restaurant.logo_url ?? '', cover_url: restaurant.cover_url ?? '',
  });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const txt = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function onImage(k: 'logo_url' | 'cover_url', e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(k);
    try {
      const url = await uploadImage(restaurant.id, file, k === 'logo_url' ? 512 : 1600);
      setF((p) => ({ ...p, [k]: url }));
      // La photo est enregistrée tout de suite, sans attendre le bouton « Enregistrer »
      const { error } = await createClient().from('restaurants').update({ [k]: url }).eq('id', restaurant.id);
      if (error) throw error;
      setMsg({ ok: true, text: k === 'logo_url' ? 'Logo enregistré.' : 'Photo de couverture enregistrée.' });
      router.refresh();
    }
    catch (err) { setMsg({ ok: false, text: errMsg(err) }); }
    setUploading(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!f.accepts_delivery && !f.accepts_pickup) { setMsg({ ok: false, text: 'Activez au moins la livraison ou la vente à emporter.' }); return; }
    setSaving(true);
    const { error } = await createClient().from('restaurants').update({
      ...f,
      description: f.description || null, cuisine: f.cuisine || null, address: f.address || null, phone: f.phone || null,
      whatsapp: f.whatsapp || null, opening_hours: f.opening_hours || null, logo_url: f.logo_url || null, cover_url: f.cover_url || null,
      delivery_fee: parseInt(f.delivery_fee, 10) || 0, min_order: parseInt(f.min_order, 10) || 0,
    }).eq('id', restaurant.id);
    setSaving(false);
    setMsg(error ? { ok: false, text: errMsg(error) } : { ok: true, text: 'Modifications enregistrées.' });
    router.refresh();
  }

  const toggleRow = (key: 'is_open' | 'accepts_delivery' | 'accepts_pickup', label: string, hint: string) => (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <span><span className="block text-sm font-medium">{label}</span><span className="block text-sm text-ink-500">{hint}</span></span>
      <input type="checkbox" className="peer sr-only" checked={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.checked })} />
      <span className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-piment-600 ${f[key] ? 'bg-ok-600' : 'bg-ink-200'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${f[key] ? 'left-[18px]' : 'left-0.5'}`} />
      </span>
    </label>
  );

  const imageBox = (k: 'logo_url' | 'cover_url', label: string, wide: boolean) => (
    <div>
      <p className="label">{label}</p>
      <label className={`flex cursor-pointer items-center justify-center overflow-hidden rounded-md border border-dashed border-ink-200 bg-ink-50 text-xs text-ink-500 hover:border-ink-400 ${wide ? 'aspect-[16/9] w-full' : 'h-28 w-28'}`}>
        {uploading === k ? <Loader2 className="h-5 w-5 animate-spin" /> : f[k] ? <img src={f[k]} alt="" className="h-full w-full object-cover" /> : <span className="flex flex-col items-center gap-1"><ImagePlus className="h-5 w-5" />Choisir une image</span>}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => onImage(k, e)} />
      </label>
    </div>
  );

  return (
    <form onSubmit={save}>
      <PageHeader title="Paramètres" description="Ces informations apparaissent sur votre page publique et dans l’annuaire."
        actions={<>{msg && <span className={`text-sm ${msg.ok ? 'text-ok-700' : 'text-red-700'}`}>{msg.text}</span>}<button disabled={saving || !!uploading} className="btn-primary">{saving ? 'Enregistrement…' : 'Enregistrer'}</button></>} />

      <Section title="Service" description="Fermez temporairement les commandes sans masquer votre page.">
        <div className="divide-y divide-ink-100">
          {toggleRow('is_open', 'Ouvert aux commandes', 'Les clients peuvent commander en ce moment.')}
          {toggleRow('accepts_delivery', 'Livraison', 'Vos livreurs apportent les commandes.')}
          {toggleRow('accepts_pickup', 'À emporter', 'Les clients récupèrent leur commande sur place.')}
        </div>
        <div className="mt-5 grid gap-4 border-t border-ink-100 pt-5 sm:grid-cols-2">
          <div><label className="label" htmlFor="fee">Frais de livraison (FCFA)</label><input id="fee" type="number" min={0} className="input num" value={f.delivery_fee} onChange={txt('delivery_fee')} /></div>
          <div><label className="label" htmlFor="min">Commande minimum (FCFA)</label><input id="min" type="number" min={0} className="input num" value={f.min_order} onChange={txt('min_order')} /></div>
        </div>
      </Section>

      <Section title="Restaurant" description="Nom, cuisine et présentation affichés aux clients.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label" htmlFor="name">Nom</label><input id="name" required className="input" value={f.name} onChange={txt('name')} /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="desc">Présentation</label><textarea id="desc" rows={3} className="input" value={f.description} onChange={txt('description')} /></div>
          <div><label className="label" htmlFor="cuisine">Type de cuisine</label><input id="cuisine" className="input" placeholder="Africaine, grillades…" value={f.cuisine} onChange={txt('cuisine')} /></div>
          <div><label className="label" htmlFor="hours">Horaires</label><input id="hours" className="input" placeholder="Lundi au samedi, 11 h à 22 h" value={f.opening_hours} onChange={txt('opening_hours')} /></div>
        </div>
      </Section>

      <Section title="Coordonnées" description="Où vous trouver et comment vous joindre.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="city">Ville</label><input id="city" required className="input" value={f.city} onChange={txt('city')} /></div>
          <div><label className="label" htmlFor="addr">Quartier et repère</label><input id="addr" className="input" value={f.address} onChange={txt('address')} /></div>
          <div><label className="label" htmlFor="phone">Téléphone</label><input id="phone" type="tel" className="input" value={f.phone} onChange={txt('phone')} /></div>
          <div><label className="label" htmlFor="wa">WhatsApp</label><input id="wa" type="tel" className="input" value={f.whatsapp} onChange={txt('whatsapp')} /></div>
        </div>
      </Section>

      <Section id="images" title="Images" description="La photo de couverture est la première chose que voient vos clients, dans l’annuaire comme sur votre page.">
        {!f.cover_url && (
          <div className="mb-5 flex gap-3 rounded-md border border-mangue-400 bg-mangue-50 p-4 text-sm">
            <Camera className="mt-0.5 h-4 w-4 shrink-0 text-mangue-700" />
            <p className="text-ink-700"><b>Ajoutez une photo de couverture.</b> Sans elle, votre restaurant s’affiche avec un simple fond vert. Votre plat phare, la salle ou la devanture donnent tout de suite envie d’entrer.</p>
          </div>
        )}
        <div className="grid gap-6 sm:grid-cols-[auto_1fr]">
          {imageBox('logo_url', 'Logo', false)}
          {imageBox('cover_url', 'Couverture', true)}
        </div>
        <div className="mt-5"><PhotoTips /></div>
      </Section>
    </form>
  );
}
