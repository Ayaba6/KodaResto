'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ExternalLink, LogOut, Menu as MenuIcon, Plus, ShieldCheck, Store, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Logo } from './ui';
import InstallButton from './InstallButton';
import { forgetAppHome, rememberAppHome } from './PwaRegister';

export default function AdminNav() {
  const path = usePathname();
  const router = useRouter();
  const [pending, setPending] = useState(0);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => { setMoreOpen(false); }, [path]);
  useEffect(() => { rememberAppHome('/admin'); }, []);

  // Restaurants en attente d'activation (pastille)
  useEffect(() => {
    createClient().from('restaurants').select('id', { count: 'exact', head: true }).eq('status', 'pending')
      .then(({ count }) => setPending(count ?? 0));
  }, [path]);

  async function logout() {
    forgetAppHome();
    await createClient().auth.signOut();
    router.push('/connexion');
    router.refresh();
  }

  const onList = path === '/admin' || path.startsWith('/admin/r');
  const onNew = path === '/admin/nouveau';
  const onSec = path === '/admin/securite';
  const link = (active: boolean) => `inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors ${active ? 'bg-white/10 text-white' : 'text-ink-300 hover:text-white'}`;
  const badge = (n: number, className = '') => n > 0 && (
    <span className={`num inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-mangue-400 px-1.5 text-[11px] font-semibold leading-5 text-ink-900 ${className}`}>{n}</span>
  );
  const tab = (active: boolean) => `relative flex w-full flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-medium ${active ? 'text-piment-600' : 'text-ink-500'}`;
  const bar = <span className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-piment-600" aria-hidden />;

  return (
    <>
      <header className="sticky top-0 z-30 bg-ink-900 md:static">
        <div className="pagne-band h-1" aria-hidden />
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo dark href="/admin" />
            <span className="rounded border border-white/15 px-2 py-0.5 text-xs text-ink-300">Administration</span>
          </div>
          {/* Ordinateur : liens dans l'en-tête */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Administration">
            <Link href="/admin" className={link(onList)}><Store className="h-4 w-4" />Restaurants{badge(pending)}</Link>
            <Link href="/admin/nouveau" className={link(onNew)}><Plus className="h-4 w-4" />Nouveau</Link>
            <a href="/" target="_blank" className={link(false)}><ExternalLink className="h-4 w-4" />Annuaire</a>
            <Link href="/admin/securite" className={link(onSec)}><ShieldCheck className="h-4 w-4" />Sécurité</Link>
            <button onClick={logout} className={link(false)}><LogOut className="h-4 w-4" />Déconnexion</button>
          </nav>
        </div>
      </header>

      {/* Mobile : barre d'onglets en bas */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Administration">
        <ul className="grid grid-cols-4">
          <li>
            <Link href="/admin" className={tab(onList)} aria-current={onList ? 'page' : undefined}>
              {onList && bar}
              <span className="relative"><Store className="h-[22px] w-[22px]" strokeWidth={onList ? 2.3 : 1.8} />{badge(pending, 'absolute -right-3 -top-1.5 ring-2 ring-white')}</span>
              Restaurants
            </Link>
          </li>
          <li>
            <Link href="/admin/nouveau" className={tab(onNew)} aria-current={onNew ? 'page' : undefined}>
              {onNew && bar}
              <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-piment-600 text-white"><Plus className="h-4 w-4" strokeWidth={2.5} /></span>
              Nouveau
            </Link>
          </li>
          <li>
            <a href="/" target="_blank" className={tab(false)}>
              <ExternalLink className="h-[22px] w-[22px]" strokeWidth={1.8} />
              Annuaire
            </a>
          </li>
          <li>
            <button type="button" onClick={() => setMoreOpen(true)} className={tab(onSec)} aria-expanded={moreOpen} aria-haspopup="dialog">
              {onSec && bar}
              <MenuIcon className="h-[22px] w-[22px]" strokeWidth={1.8} />
              Plus
            </button>
          </li>
        </ul>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-ink-950/50 md:hidden" onClick={() => setMoreOpen(false)} role="dialog" aria-modal="true" aria-label="Plus d’options">
          <div onClick={(e) => e.stopPropagation()} className="install-in w-full rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)]">
            <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
              <div>
                <p className="font-semibold">Administration KodaResto</p>
                <p className="text-xs text-ink-500">{pending > 0 ? `${pending} restaurant${pending > 1 ? 's' : ''} en attente` : 'Aucun restaurant en attente'}</p>
              </div>
              <button onClick={() => setMoreOpen(false)} className="icon-btn" aria-label="Fermer"><X className="h-5 w-5" /></button>
            </div>
            <ul className="p-2">
              {pending > 0 && (
                <li><Link href="/admin?statut=pending" className="flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] text-ink-800"><Store className="h-5 w-5 text-ink-500" />Voir les restaurants en attente</Link></li>
              )}
              <li><Link href="/admin/securite" className={`flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] ${onSec ? 'bg-piment-50 font-medium text-piment-700' : 'text-ink-800'}`}><ShieldCheck className="h-5 w-5 text-ink-500" />Sécurité du compte</Link></li>
              <li><a href="/dashboard" className="flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] text-ink-800"><Store className="h-5 w-5 text-ink-500" />Espace restaurant</a></li>
              <li><InstallButton className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[15px] text-ink-800" label="Installer KodaResto Pro" /></li>
              <li className="mt-1 border-t border-ink-100 pt-1">
                <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[15px] text-red-700"><LogOut className="h-5 w-5" />Déconnexion</button>
              </li>
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
