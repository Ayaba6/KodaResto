'use client';

import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import LogoMark from '@/components/LogoMark';
import { readAppHome } from '@/components/PwaRegister';

/**
 * Point d'entrée de l'appli « KodaResto Pro » (adresse à partager : /pro).
 * Ouvre l'espace retenu sur ce téléphone (tableau de bord, administration ou
 * espace livreur) ; sinon le tableau de bord, qui demande la connexion si besoin.
 */
export default function Pro() {
  useEffect(() => {
    const home = readAppHome();
    const ok = !!home && /^\/(dashboard|admin|livreur)(\/|$)/.test(home);
    window.location.replace(ok ? home! : '/dashboard');
  }, []);

  return (
    <div className="pagne flex min-h-screen flex-col items-center justify-center gap-5 bg-ink-900 text-white">
      <LogoMark className="h-16 w-16 rounded-2xl ring-1 ring-white/20" />
      <p className="font-display text-2xl font-extrabold tracking-tight">Koda<span className="text-mangue-400">Resto</span> Pro</p>
      <Loader2 className="h-5 w-5 animate-spin text-ink-300" aria-label="Ouverture" />
    </div>
  );
}
