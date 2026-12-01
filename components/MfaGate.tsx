'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { forgetAppHome } from './PwaRegister';
import { Logo } from './ui';

/**
 * Deuxième étape de connexion du super admin : code à 6 chiffres de l'appli
 * d'authentification. Tant qu'il n'est pas saisi, la base refuse les droits d'administration.
 */
export default function MfaGate() {
  const router = useRouter();
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    createClient().auth.mfa.listFactors().then(({ data }) => {
      const f = data?.totp?.[0];
      if (f) setFactorId(f.id);
      else setError('Aucune appli d’authentification trouvée sur ce compte.');
    });
    input.current?.focus();
  }, []);

  async function verify(value = code) {
    if (!factorId || value.length !== 6 || loading) return;
    setLoading(true);
    setError('');
    const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId, code: value });
    setLoading(false);
    if (error) {
      setError('Code incorrect ou expiré. Prenez le code affiché maintenant dans l’appli.');
      setCode('');
      input.current?.focus();
      return;
    }
    router.refresh();
  }

  async function logout() {
    forgetAppHome();
    await createClient().auth.signOut();
    router.push('/connexion');
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 p-6">
      <Logo />
      <form onSubmit={(e) => { e.preventDefault(); verify(); }} className="card-pad w-full max-w-sm text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-ok-50 text-ok-700"><ShieldCheck className="h-5 w-5" /></span>
        <h1 className="mt-4 text-lg font-semibold">Double vérification</h1>
        <p className="mt-1 text-sm text-ink-500">Entrez le code à 6 chiffres affiché dans votre appli d’authentification.</p>
        <label htmlFor="mfa-code" className="sr-only">Code à 6 chiffres</label>
        <input ref={input} id="mfa-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000"
          className="input num mt-5 h-14 text-center text-2xl font-semibold tracking-[0.5em]"
          value={code}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '').slice(0, 6);
            setCode(v);
            if (v.length === 6) verify(v);
          }} />
        {error && <p className="mt-3 flex items-center justify-center gap-2 text-sm text-red-700" role="alert"><AlertCircle className="h-4 w-4 shrink-0" />{error}</p>}
        <button disabled={loading || code.length !== 6 || !factorId} className="btn-primary btn-lg mt-5 w-full">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" />Vérification</> : 'Vérifier'}
        </button>
        <button type="button" onClick={logout} className="btn-ghost mt-2 w-full"><LogOut className="h-4 w-4" />Se déconnecter</button>
      </form>
      <p className="max-w-sm text-center text-xs text-ink-400">Téléphone perdu ? La double vérification peut être retirée depuis Supabase (procédure dans le README du projet).</p>
    </div>
  );
}
