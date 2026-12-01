'use client';

import { useEffect } from 'react';

const HOME_KEY = 'kodaresto-home';
/** Paramètre ajouté à l'adresse de démarrage de l'appli installée (voir app/manifest.ts) */
export const LAUNCH_PARAM = 'source';
export const LAUNCH_VALUE = 'pwa';

/** Retient l'écran d'accueil de l'appli installée (tableau de bord, admin ou espace livreur). */
export function rememberAppHome(path: string) {
  try { localStorage.setItem(HOME_KEY, path); } catch { /* stockage indisponible */ }
}

/** Oublie l'écran retenu (à la déconnexion). */
export function forgetAppHome() {
  try { localStorage.removeItem(HOME_KEY); } catch { /* stockage indisponible */ }
}

/**
 * Enregistre le service worker (en production uniquement).
 * Uniquement quand l'appli installée est lancée depuis son icône (adresse « /?source=pwa »),
 * on ouvre directement l'écran retenu : tableau de bord pour le gérant, admin pour le super admin,
 * espace livreur pour le livreur. Un simple lien vers l'accueil n'est jamais redirigé.
 */
export default function PwaRegister() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.pathname === '/' && url.searchParams.get(LAUNCH_PARAM) === LAUNCH_VALUE) {
      let home: string | null = null;
      try { home = localStorage.getItem(HOME_KEY); } catch { /* stockage indisponible */ }
      if (home && home !== '/') { window.location.replace(home); return; }
      url.searchParams.delete(LAUNCH_PARAM);
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => { /* le site fonctionne sans */ });
  }, []);
  return null;
}
