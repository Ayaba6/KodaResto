'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errMsg } from '@/lib/utils';

export default function Onboarding({ defaults }: { defaults: { restaurant?: string; city?: string; phone?: string; cuisine?: string } }) {
  const router = useRouter();
  const [f, setF] = useState({ name: defaults.restaurant ?? '', city: defaults.city ?? '', phone: defaults.phone ?? '', cuisine: defaults.cuisine ?? '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await createClient().rpc('create_restaurant', {
      p_name: f.name, p_city: f.city, p_phone: f.phone, p_cuisine: f.cuisine || null,
    });
    setLoading(false);
    if (error) { setError(errMsg(error)); return; }
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card mx-auto mt-16 max-w-md space-y-3">
      <h1 className="text-xl font-bold">Créez votre restaurant</h1>
      <div><label className="label">Nom du restaurant</label><input required className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <div><label className="label">Ville</label><input required className="input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></div>
      <div><label className="label">Téléphone / WhatsApp</label><input required className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
      <div><label className="label">Type de cuisine</label><input className="input" value={f.cuisine} onChange={(e) => setF({ ...f, cuisine: e.target.value })} /></div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={loading} className="btn-primary w-full">Créer</button>
    </form>
  );
}
