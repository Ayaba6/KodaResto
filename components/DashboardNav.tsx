'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { BookOpen, Bike, ExternalLink, LayoutDashboard, LogOut, Receipt, Settings, ShieldCheck, UtensilsCrossed } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Logo } from './ui';
import InstallButton from './InstallButton';
import { rememberAppHome } from './PwaRegister';

const LINKS = [
  { href: '/dashboard', label: 'Vue d’ensemble', icon: LayoutDashboard },
  { href: '/dashboard/commandes', label: 'Commandes', icon: Receipt },
  { href: '/dashboard/menu-du-jour', label: 'Menu du jour', icon: UtensilsCrossed },
  { href: '/dashboard/menu', label: 'Carte', icon: BookOpen },
  { href: '/dashboard/livreurs', label: 'Livreurs', icon: Bike },
  { href: '/dashboard/parametres', label: 'Paramètres', icon: Settings },
];

export default function DashboardNav({ name, slug, isAdmin, isOpen }: { name: string; slug: string; isAdmin: boolean; isOpen: boolean }) {
  const path = usePathname();
  const router = useRouter();
  useEffect(() => { rememberAppHome('/dashboard'); }, []);

  async function logout() {
    await createClient().auth.signOut();
    router.push('/connexion');
    router.refresh();
  }

  const item = (active: boolean) =>
    `flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors ${active ? 'bg-white/10 font-medium text-white' : 'text-ink-300 hover:bg-white/5 hover:text-white'}`;

  return (
    <aside className="relative bg-ink-900 md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col">
      <div className="pagne-band h-1 w-full" aria-hidden />
      <div className="flex items-center justify-between px-4 py-4 md:block md:px-5 md:py-5">
        <Logo dark href="/dashboard" />
        <div className="md:mt-6">
          <div className="hidden rounded-md border border-white/10 p-3 md:block">
            <p className="truncate text-sm font-medium text-white">{name}</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-300">
              <span className={`h-1.5 w-1.5 rounded-full ${isOpen ? 'bg-emerald-400' : 'bg-ink-400'}`} />
              {isOpen ? 'Ouvert aux commandes' : 'Fermé'}
            </p>
          </div>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible md:pb-0" aria-label="Navigation">
        {LINKS.map((l) => {
          const active = l.href === '/dashboard' ? path === l.href : path.startsWith(l.href);
          return <Link key={l.href} href={l.href} className={item(active)} aria-current={active ? 'page' : undefined}><l.icon className="h-4 w-4 shrink-0" />{l.label}</Link>;
        })}
      </nav>
      <div className="hidden space-y-1 border-t border-white/10 p-3 md:block">
        <a href={`/r/${slug}`} target="_blank" className={item(false)}><ExternalLink className="h-4 w-4" />Ma page publique</a>
        <InstallButton className={`${item(false)} w-full`} label="Installer l’application" />
        {isAdmin && <a href="/admin" className={item(false)}><ShieldCheck className="h-4 w-4" />Administration</a>}
        <button onClick={logout} className={`${item(false)} w-full`}><LogOut className="h-4 w-4" />Déconnexion</button>
      </div>
    </aside>
  );
}
