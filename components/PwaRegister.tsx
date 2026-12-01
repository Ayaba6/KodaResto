'use client';

import { useEffect } from 'react';

const HOME_KEY = 'kodaresto-home';
/** Paramètre ajouté à l'adresse de démarrage de l'appli installée (voir public/manifest-client.webmanifest) */
export const LAUNCH_PARAM = 'source';
export const LAUNCH_VALUE = 'pwa';

/** Retient l'écran d'accueil de l'appli installée (tableau de bord, admin ou espace livreur). */
export function rememberAppHome(path: string) {
  try { localStorage.setItem(HOME_KEY, path); } catch { /* stockage indisponible */ }
}

/** Écran retenu sur cet appareil, ou null. */
export function readAppHome() {
  try { return localStorage.getItem(HOME_KEY); } catch { return null; }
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
      // Gérant, admin ou livreur : leur espace ; client : le parcours de commande
      window.location.replace(home && home !== '/' ? home : '/commander');
      return;
    }
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => { /* le site fonctionne sans */ });
  }, []);
  return null;
}
