'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  BookOpen, Bike, ExternalLink, LayoutDashboard, LogOut, Menu as MenuIcon, QrCode, Receipt, Settings, ShieldCheck, Users, UtensilsCrossed, X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Logo } from './ui';
import InstallButton from './InstallButton';
import { forgetAppHome, rememberAppHome } from './PwaRegister';
import { staffCanOpen } from './RoleGate';

const LINKS = [
  { href: '/dashboard', label: 'Vue d’ensemble', short: 'Accueil', icon: LayoutDashboard },
  { href: '/dashboard/commandes', label: 'Commandes', short: 'Commandes', icon: Receipt },
  { href: '/dashboard/menu-du-jour', label: 'Menu du jour', short: 'Du jour', icon: UtensilsCrossed },
  { href: '/dashboard/menu', label: 'Carte', short: 'Carte', icon: BookOpen },
  { href: '/dashboard/livreurs', label: 'Livreurs', short: 'Livreurs', icon: Bike },
  { href: '/dashboard/equipe', label: 'Équipe', short: 'Équipe', icon: Users },
  { href: '/dashboard/partager', label: 'QR code & affiche', short: 'Partager', icon: QrCode },
  { href: '/dashboard/parametres', label: 'Paramètres', short: 'Paramètres', icon: Settings },
];

type Props = { restaurantId: string; name: string; slug: string; isAdmin: boolean; isOpen: boolean; role: string };

export default function DashboardNav({ restaurantId, name, slug, isAdmin, isOpen, role }: Props) {
  const staff = role === 'staff';
  // Les employés ne voient que les pages qui leur sont ouvertes
  const links = staff ? LINKS.filter((l) => staffCanOpen(l.href)) : LINKS;
  const TABS = staff ? links : links.slice(0, 4);   // barre du bas sur mobile
  const MORE = staff ? [] : links.slice(4);         // dans « Plus »
  const path = usePathname();
  const router = useRouter();
  const [newOrders, setNewOrders] = useState(0);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => { rememberAppHome(staff ? '/dashboard/commandes' : '/dashboard'); }, [staff]);
  useEffect(() => { setMoreOpen(false); }, [path]);

  // Nombre de commandes en attente d'acceptation, mis à jour en direct
  useEffect(() => {
    const supabase = createClient();
    const load = () => supabase.from('orders').select('id', { count: 'exact', head: true })
      .eq('restaurant_id', restaurantId).eq('status', 'nouvelle')
      .then(({ count }) => setNewOrders(count ?? 0));
    load();
    const channel = supabase.channel(`nav-orders-${restaurantId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${restaurantId}` }, () => load())
      .subscribe();
    const t = setInterval(load, 60000);
    return () => { supabase.removeChannel(channel); clearInterval(t); };
  }, [restaurantId]);

  async function logout() {
    forgetAppHome();
    await createClient().auth.signOut();
    router.push('/connexion');
    router.refresh();
  }

  const isActive = (href: string) => (href === '/dashboard' ? path === href : path.startsWith(href));
  const item = (active: boolean) =>
    `flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors ${active ? 'bg-white/10 font-medium text-white' : 'text-ink-300 hover:bg-white/5 hover:text-white'}`;
  const badge = (n: number, className = '') => n > 0 && (
    <span className={`num inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-piment-600 px-1.5 text-[11px] font-semibold leading-5 text-white ${className}`}>
      {n > 99 ? '99+' : n}
    </span>
  );
  const status = (
    <span className="flex items-center gap-1.5 text-xs text-ink-300">
      <span className={`h-1.5 w-1.5 rounded-full ${isOpen ? 'bg-emerald-400' : 'bg-ink-400'}`} />
      {isOpen ? 'Ouvert aux commandes' : 'Fermé'}
    </span>
  );

  return (
    <>
      {/* ───────── Ordinateur : barre latérale ───────── */}
      <aside className="relative hidden bg-ink-900 md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col">
        <div className="pagne-band h-1 w-full" aria-hidden />
        <div className="px-5 py-5">
          <Logo dark href="/dashboard" />
          <div className="mt-6 rounded-md border border-white/10 p-3">
            <p className="truncate text-sm font-medium text-white">{name}</p>
            <p className="mt-1">{status}</p>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Navigation">
          {links.map((l) => {
            const active = isActive(l.href);
            return (
              <Link key={l.href} href={l.href} className={item(active)} aria-current={active ? 'page' : undefined}>
                <l.icon className="h-4 w-4 shrink-0" /><span className="flex-1">{l.label}</span>
                {l.href === '/dashboard/commandes' && badge(newOrders)}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-1 border-t border-white/10 p-3">
          <a href={`/r/${slug}`} target="_blank" className={item(false)}><ExternalLink className="h-4 w-4" />Ma page publique</a>
          <InstallButton className={`${item(false)} w-full`} label="Installer KodaResto Pro" />
          {isAdmin && <a href="/admin" className={item(false)}><ShieldCheck className="h-4 w-4" />Administration</a>}
          <button onClick={logout} className={`${item(false)} w-full`}><LogOut className="h-4 w-4" />Déconnexion</button>
        </div>
      </aside>

      {/* ───────── Mobile : en-tête compact ───────── */}
      <header className="sticky top-0 z-30 bg-ink-900 md:hidden">
        <div className="pagne-band h-1 w-full" aria-hidden />
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Logo dark href="/dashboard" />
          </div>
          <div className="min-w-0 text-right">
            <p className="truncate text-sm font-medium text-white">{name}</p>
            {status}
          </div>
        </div>
      </header>

      {/* ───────── Mobile : barre d'onglets en bas ───────── */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Navigation">
        <ul className={`grid ${staff ? 'grid-cols-2' : 'grid-cols-5'}`}>
          {TABS.map((t) => {
            const active = isActive(t.href);
            return (
              <li key={t.href}>
                <Link href={t.href} aria-current={active ? 'page' : undefined}
                  className={`relative flex flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-medium ${active ? 'text-piment-600' : 'text-ink-500'}`}>
                  {active && <span className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-piment-600" aria-hidden />}
                  <span className="relative">
                    <t.icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.3 : 1.8} />
                    {t.href === '/dashboard/commandes' && badge(newOrders, 'absolute -right-3 -top-1.5 ring-2 ring-white')}
                  </span>
                  {t.short}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setMoreOpen(true)} aria-expanded={moreOpen} aria-haspopup="dialog"
              className={`relative flex w-full flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-medium ${MORE.some((m) => isActive(m.href)) ? 'text-piment-600' : 'text-ink-500'}`}>
              {MORE.some((m) => isActive(m.href)) && <span className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-piment-600" aria-hidden />}
              <MenuIcon className="h-[22px] w-[22px]" strokeWidth={1.8} />
              Plus
            </button>
          </li>
        </ul>
      </nav>

      {/* ───────── Mobile : panneau « Plus » ───────── */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-ink-950/50 md:hidden" onClick={() => setMoreOpen(false)} role="dialog" aria-modal="true" aria-label="Plus d’options">
          <div onClick={(e) => e.stopPropagation()} className="install-in w-full rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)]">
            <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
              <div className="min-w-0">
                <p className="truncate font-semibold">{name}</p>
                <p className="text-xs text-ink-500">{isOpen ? 'Ouvert aux commandes' : 'Fermé'}</p>
              </div>
              <button onClick={() => setMoreOpen(false)} className="icon-btn" aria-label="Fermer"><X className="h-5 w-5" /></button>
            </div>
            <ul className="p-2">
              {MORE.map((m) => (
                <li key={m.href}>
                  <Link href={m.href} className={`flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] ${isActive(m.href) ? 'bg-piment-50 font-medium text-piment-700' : 'text-ink-800'}`}>
                    <m.icon className="h-5 w-5 text-ink-500" />{m.label}
                  </Link>
                </li>
              ))}
              <li><a href={`/r/${slug}`} target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] text-ink-800"><ExternalLink className="h-5 w-5 text-ink-500" />Ma page publique</a></li>
              <li><InstallButton className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[15px] text-ink-800" label="Installer KodaResto Pro" /></li>
              {isAdmin && <li><a href="/admin" className="flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] text-ink-800"><ShieldCheck className="h-5 w-5 text-ink-500" />Administration</a></li>}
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
