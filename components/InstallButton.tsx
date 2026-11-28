'use client';

import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

/** Bouton « Installer l'application ». Android/Chrome : invite native. iPhone : explication « Partager > Sur l'écran d'accueil ». */
export default function InstallButton({ className = 'btn-outline', label = 'Installer l’application' }: { className?: string; label?: string }) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as BeforeInstallPromptEvent); };
    const onInstalled = () => { setInstalled(true); setDeferred(null); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);

  if (installed || (!deferred && !ios)) return null;

  async function install() {
    if (deferred) { await deferred.prompt(); await deferred.userChoice; setDeferred(null); }
    else setHelp(true);
  }

  return (
    <>
      <button type="button" onClick={install} className={className}><Download className="h-4 w-4" />{label}</button>
      {help && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/50 p-4 sm:items-center" onClick={() => setHelp(false)} role="dialog" aria-modal="true">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-xl bg-white p-5 text-ink-900">
            <div className="flex items-center justify-between">
              <h3 className="section-title">Installer sur iPhone</h3>
              <button onClick={() => setHelp(false)} className="icon-btn" aria-label="Fermer"><X className="h-4 w-4" /></button>
            </div>
            <ol className="mt-3 space-y-2 text-sm text-ink-600">
              <li className="flex items-center gap-2">1. Touchez <Share className="h-4 w-4 text-ink-900" /> Partager en bas de Safari</li>
              <li>2. Choisissez « Sur l’écran d’accueil »</li>
              <li>3. Touchez « Ajouter »</li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
}
