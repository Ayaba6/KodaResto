'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Copy, Check, Loader2, ShieldCheck, ShieldOff, Smartphone } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Notice, PageHeader } from '@/components/ui';

type Enrolling = { factorId: string; qr: string; secret: string };

const qrSrc = (qr: string) => (qr.startsWith('data:') ? qr : `data:image/svg+xml;utf-8,${encodeURIComponent(qr)}`);
const groups = (s: string) => s.replace(/(.{4})/g, '$1 ').trim();

export default function Securite() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState<{ id: string; created_at: string } | null>(null);
  const [enrolling, setEnrolling] = useState<Enrolling | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const { data } = await createClient().auth.mfa.listFactors();
    const f = data?.totp?.[0];
    setActive(f ? { id: f.id, created_at: f.created_at } : null);
    setReady(true);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function start() {
    setBusy(true);
    setError('');
    const supabase = createClient();
    // Une tentative précédente non terminée bloquerait la nouvelle : on la retire
    const { data: list } = await supabase.auth.mfa.listFactors();
    for (const f of list?.all ?? []) {
      if (f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `KodaResto ${Date.now()}` });
    setBusy(false);
    if (error || !data) { setError(error?.message ?? 'Activation impossible pour le moment.'); return; }
    setEnrolling({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    if (!enrolling || code.length !== 6) return;
    setBusy(true);
    setError('');
    const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId: enrolling.factorId, code });
    setBusy(false);
    if (error) { setError('Code incorrect. Vérifiez l’heure du téléphone et saisissez le code affiché maintenant.'); setCode(''); return; }
    setEnrolling(null);
    setCode('');
    setDone(true);
    await load();
    router.refresh();
  }

  async function disable() {
    if (!active || !window.confirm('Désactiver la double vérification ? Le mot de passe suffira de nouveau pour administrer la plateforme.')) return;
    setBusy(true);
    setError('');
    const { error } = await createClient().auth.mfa.unenroll({ factorId: active.id });
    setBusy(false);
    if (error) { setError(error.message); return; }
    setDone(false);
    await load();
    router.refresh();
  }

  function copySecret() {
    if (!enrolling) return;
    navigator.clipboard.writeText(enrolling.secret).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }

  return (
    <>
      <PageHeader title="Sécurité du compte"
        description="La double vérification protège l’administration : en plus du mot de passe, un code à 6 chiffres de votre téléphone est demandé à chaque connexion." />

      {!ready ? (
        <div className="flex items-center gap-2 text-sm text-ink-500"><Loader2 className="h-4 w-4 animate-spin" />Chargement</div>
      ) : active ? (
        <div className="max-w-xl space-y-5">
          {done && <Notice tone="ok" icon={CheckCircle2}>Double vérification activée. Le code sera demandé à votre prochaine connexion.</Notice>}
          <div className="card-pad flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ok-50 text-ok-700"><ShieldCheck className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Double vérification activée</p>
              <p className="mt-0.5 text-sm text-ink-500">Depuis le {new Date(active.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}. Gardez votre appli d’authentification sur votre téléphone.</p>
              <button onClick={disable} disabled={busy} className="btn btn-sm mt-4 border border-red-200 text-red-700 hover:bg-red-50"><ShieldOff className="h-3.5 w-3.5" />Désactiver</button>
            </div>
          </div>
        </div>
      ) : enrolling ? (
        <form onSubmit={confirm} className="card-pad grid max-w-3xl gap-8 md:grid-cols-[220px_1fr]">
          <div className="mx-auto w-full max-w-[220px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrSrc(enrolling.qr)} alt="QR code à scanner avec l’appli d’authentification" className="aspect-square w-full rounded-lg border border-ink-200 bg-white p-2" />
          </div>
          <div className="space-y-5">
            <ol className="space-y-3 text-sm">
              <li><b>1.</b> Installez <b>Google Authenticator</b>, <b>Microsoft Authenticator</b> ou <b>Authy</b> sur votre téléphone.</li>
              <li><b>2.</b> Dans l’appli, ajoutez un compte et scannez ce QR code.</li>
              <li><b>3.</b> Saisissez ci-dessous le code à 6 chiffres qui s’affiche.</li>
            </ol>
            <div className="rounded-md bg-ink-50 px-3 py-2 text-sm">
              <p className="text-ink-500">Impossible de scanner ? Saisissez cette clé dans l’appli :</p>
              <div className="mt-1 flex items-center gap-2">
                <code className="num break-all font-semibold text-ink-900">{groups(enrolling.secret)}</code>
                <button type="button" onClick={copySecret} className="icon-btn shrink-0" aria-label="Copier la clé">{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}</button>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="totp">Code à 6 chiffres</label>
              <div className="flex gap-2">
                <input id="totp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required placeholder="000000"
                  className="input num h-11 max-w-[11rem] text-center text-lg tracking-[0.4em]"
                  value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
                <button disabled={busy || code.length !== 6} className="btn-primary h-11">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Activer'}</button>
              </div>
            </div>
            {error && <p className="flex items-center gap-2 text-sm text-red-700" role="alert"><AlertCircle className="h-4 w-4 shrink-0" />{error}</p>}
          </div>
        </form>
      ) : (
        <div className="max-w-xl space-y-5">
          <div className="card-pad flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-warn-50 text-warn-700"><Smartphone className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Double vérification désactivée</p>
              <p className="mt-0.5 text-sm text-ink-500">Ce compte peut créer, suspendre et supprimer des restaurants. Activez la double vérification pour qu’un mot de passe volé ne suffise pas.</p>
              <button onClick={start} disabled={busy} className="btn-primary mt-4">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}Activer la double vérification</button>
            </div>
          </div>
          {error && <p className="flex items-center gap-2 text-sm text-red-700" role="alert"><AlertCircle className="h-4 w-4 shrink-0" />{error}</p>}
        </div>
      )}
    </>
  );
}
