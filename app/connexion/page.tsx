'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, KeyRound, Loader2, Lock, Mail, Smartphone } from 'lucide-react';
import { isValidPin, normalizePhone, phoneToEmail } from '@/lib/phone-login';
import { createClient } from '@/lib/supabase/client';
import { Logo } from '@/components/ui';

function ConnexionForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<'phone' | 'email'>('phone');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (mode === 'phone') {
      if (normalizePhone(phone).length < 11) { setError('Numéro de téléphone incomplet.'); return; }
      if (!isValidPin(pin)) { setError('Le code PIN contient 6 chiffres.'); return; }
    }
    setLoading(true);
    const credentials = mode === 'phone'
      ? { email: phoneToEmail(phone), password: pin }
      : { email: email.trim(), password };
    const { error } = await createClient().auth.signInWithPassword(credentials);
    setLoading(false);
    if (error) {
      setError(mode === 'phone' ? 'Numéro ou code PIN incorrect.' : 'Email ou mot de passe incorrect.');
      return;
    }
    router.push(params.get('next') || '/dashboard');
    router.refresh();
  }

  function switchMode(next: 'phone' | 'email') { setMode(next); setError(''); }

  return (
    <form onSubmit={submit} className="w-full max-w-sm space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Espace pro</h1>
        <p className="mt-1 text-sm text-ink-500">Gérants, équipes et administrateurs KodaResto.</p>
      </div>
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-ink-200 bg-white p-1" role="tablist" aria-label="Mode de connexion">
        <button type="button" role="tab" aria-selected={mode === 'phone'} onClick={() => switchMode('phone')}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-sm font-medium ${mode === 'phone' ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-ink-50'}`}>
          <Smartphone className="h-4 w-4" />Téléphone
        </button>
        <button type="button" role="tab" aria-selected={mode === 'email'} onClick={() => switchMode('email')}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-sm font-medium ${mode === 'email' ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-ink-50'}`}>
          <Mail className="h-4 w-4" />Email
        </button>
      </div>

      {mode === 'phone' ? (
        <>
          <div>
            <label className="label" htmlFor="phone">Numéro de téléphone</label>
            <div className="relative">
              <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input id="phone" type="tel" inputMode="tel" required autoComplete="tel" placeholder="70 00 00 00"
                className="input h-11 pl-9" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="pin">Code PIN</label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input id="pin" type="password" inputMode="numeric" required autoComplete="current-password" maxLength={6}
                placeholder="6 chiffres" className={`input num h-11 pl-9 ${pin ? 'tracking-[0.4em]' : ''}`}
                value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} />
            </div>
            <p className="hint">Code reçu de Kodalink ou de votre gérant.</p>
          </div>
        </>
      ) : (
        <>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input id="email" type="email" required autoComplete="email" className="input h-11 pl-9" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="password">Mot de passe</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input id="password" type="password" required autoComplete="current-password" className="input h-11 pl-9" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          </div>
        </>
      )}
      {error && <p className="flex items-center gap-2 text-sm text-red-700" role="alert"><AlertCircle className="h-4 w-4" />{error}</p>}
      <button disabled={loading} className="btn-primary btn-lg w-full">{loading ? <><Loader2 className="h-4 w-4 animate-spin" />Connexion</> : 'Se connecter'}</button>
      <div className="space-y-2 border-t border-ink-100 pt-4 text-sm text-ink-500">
        <p>Code oublié ? Demandez-en un nouveau à votre gérant ou à <Link href="/inscription" className="font-medium text-piment-700 hover:underline">Kodalink</Link>.</p>
        <p>Livreur ? Ouvrez le lien reçu sur WhatsApp, sans mot de passe.</p>
      </div>
    </form>
  );
}

export default function Connexion() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="pagne relative hidden flex-col justify-between bg-ink-900 p-10 text-white lg:flex">
        <div className="pagne-band absolute inset-x-0 top-0 h-1" aria-hidden />
        <Logo dark />
        <div>
          <p className="font-display text-5xl font-bold leading-[0.95]">Le service commence ici.</p>
          <p className="mt-4 max-w-md text-ink-300">Menu du jour, commandes en direct, livreurs : tout votre restaurant sur un écran.</p>
        </div>
        <p className="text-sm text-ink-400">Propulsé par Kodalink</p>
      </div>
      <div className="flex flex-col">
        <div className="p-6 lg:hidden"><Logo /></div>
        <div className="flex flex-1 items-center justify-center px-6 pb-16 lg:pb-0">
          <Suspense><ConnexionForm /></Suspense>
        </div>
      </div>
    </div>
  );
}
