'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Share, SquarePlus, X } from 'lucide-react';
import LogoMark from './LogoMark';
import { isProPath } from '@/lib/pro-meta';

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

const DISMISS_KEY = 'kodaresto-install-dismissed';
const PRO_DISMISS_KEY = 'kodaresto-pro-install-dismissed';
const SNOOZE_DAYS = 3;   // « Plus tard » : on repropose après 3 jours
const DELAY_MS = 1500;   // laisse la page s'afficher avant le bandeau

function snoozed(key: string) {
  try {
    const t = Number(localStorage.getItem(key) || 0);
    return Date.now() - t < SNOOZE_DAYS * 24 * 3600 * 1000;
  } catch { return false; }
}

/**
 * Bandeau d'installation qui s'ouvre automatiquement à l'arrivée sur le site.
 * - Android / Chrome / Edge : le bouton « Installer » déclenche la fenêtre d'installation du navigateur.
 * - iPhone / iPad (Safari) : le bandeau explique « Partager > Sur l'écran d'accueil » (Apple ne permet pas mieux).
 */
export default function InstallPrompt() {
  // Pages pro : on propose l'appli « KodaResto Pro » (manifeste séparé), ailleurs l'appli client
  const pro = isProPath(usePathname() ?? '');
  const key = pro ? PRO_DISMISS_KEY : DISMISS_KEY;
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [mode, setMode] = useState<'android' | 'ios' | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    setOpen(false);
    if (standalone || snoozed(key)) return;

    const ua = navigator.userAgent;
    const isIos = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const early = (window as unknown as { __kodaInstall?: BeforeInstallPromptEvent }).__kodaInstall;

    if (isIos && isSafari) {
      timer = setTimeout(() => { setMode('ios'); setOpen(true); }, DELAY_MS);
      return () => clearTimeout(timer);
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setMode('android');
      timer = setTimeout(() => setOpen(true), DELAY_MS);
    };
    const onInstalled = () => { setOpen(false); setDeferred(null); };
    if (early) onPrompt(early);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      if (timer) clearTimeout(timer);
    };
  }, [key]);

  function later() {
    try { localStorage.setItem(key, String(Date.now())); } catch { /* stockage indisponible */ }
    setOpen(false);
  }

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    setDeferred(null);
    (window as unknown as { __kodaInstall?: BeforeInstallPromptEvent }).__kodaInstall = undefined; // une invitation ne sert qu'une fois
    if (outcome === 'dismissed') later(); else setOpen(false);
  }

  if (!open || !mode) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center p-3 sm:bottom-4 sm:p-0" role="dialog" aria-labelledby="install-title" aria-live="polite">
      <div className="install-in pointer-events-auto w-full max-w-md overflow-hidden rounded-xl border border-ink-100 bg-white shadow-2xl shadow-ink-900/25">
        <div className="flex items-start gap-3 p-4">
          {pro
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src="/icons/pro-192.png" alt="" className="h-12 w-12 shrink-0 rounded-[11px]" />
            : <LogoMark className="h-12 w-12 shrink-0 rounded-[11px]" />}
          <div className="min-w-0 flex-1">
            <p id="install-title" className="font-semibold">{pro ? 'Installer KodaResto Pro' : 'Installer KodaResto'}</p>
            <p className="mt-0.5 text-sm text-ink-500">
              {pro
                ? 'L’appli de votre restaurant : commandes en direct, menu du jour et livreurs, ouverts en un geste.'
                : mode === 'android'
                  ? 'Ajoutez l’appli à votre écran d’accueil : ouverture en un geste, plein écran, sans passer par le navigateur.'
                  : 'Ajoutez l’appli à votre écran d’accueil pour l’ouvrir en un geste, en plein écran.'}
            </p>
          </div>
          <button onClick={later} className="icon-btn -mr-2 -mt-2" aria-label="Fermer"><X className="h-4 w-4" /></button>
        </div>

        {mode === 'android' ? (
          <div className="flex gap-2 border-t border-ink-100 p-3">
            <button onClick={later} className="btn-ghost flex-1">Plus tard</button>
            <button onClick={install} className="btn-primary flex-1">Installer</button>
          </div>
        ) : (
          <ol className="space-y-2 border-t border-ink-100 bg-ink-50 px-4 py-3 text-sm text-ink-700">
            <li className="flex items-center gap-2">
              <span className="num flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-semibold ring-1 ring-ink-200">1</span>
              Touchez <Share className="h-4 w-4 text-ink-900" aria-label="Partager" /> en bas de Safari
            </li>
            <li className="flex items-center gap-2">
              <span className="num flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-semibold ring-1 ring-ink-200">2</span>
              Choisissez <SquarePlus className="h-4 w-4 text-ink-900" aria-hidden /> « Sur l’écran d’accueil »
            </li>
          </ol>
        )}
      </div>
    </div>
  );
}
