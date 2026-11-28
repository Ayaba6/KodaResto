'use client';

import { useEffect } from 'react';

const HOME_KEY = 'kodaresto-home';

/** Retient l'écran d'accueil de l'appli installée (tableau de bord ou espace livreur). */
export function rememberAppHome(path: string) {
  try { localStorage.setItem(HOME_KEY, path); } catch { /* stockage indisponible */ }
}

/**
 * Enregistre le service worker (en production uniquement).
 * Quand l'appli installée s'ouvre sur l'accueil public, renvoie le gérant vers son tableau de bord
 * et le livreur vers son espace.
 */
export default function PwaRegister() {
  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone && window.location.pathname === '/') {
      try {
        const home = localStorage.getItem(HOME_KEY);
        if (home && home !== '/') { window.location.replace(home); return; }
      } catch { /* stockage indisponible */ }
    }
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => { /* le site fonctionne sans */ });
  }, []);
  return null;
}
