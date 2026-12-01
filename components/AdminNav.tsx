'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ExternalLink, LogOut, Plus, Store } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Logo } from './ui';

export default function AdminNav() {
  const path = usePathname();
  const router = useRouter();
  async function logout() {
    await createClient().auth.signOut();
    router.push('/connexion');
    router.refresh();
  }
  const link = (active: boolean) => `inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors ${active ? 'bg-white/10 text-white' : 'text-ink-300 hover:text-white'}`;
  return (
    <header className="bg-ink-900">
      <div className="pagne-band h-1" aria-hidden />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo dark href="/admin" />
          <span className="rounded border border-white/15 px-2 py-0.5 text-xs text-ink-300">Administration</span>
        </div>
        <nav className="flex flex-wrap items-center gap-1">
          <Link href="/admin" className={link(path === '/admin' || path.startsWith('/admin/r'))}><Store className="h-4 w-4" />Restaurants</Link>
          <Link href="/admin/nouveau" className={link(path === '/admin/nouveau')}><Plus className="h-4 w-4" />Nouveau</Link>
          <a href="/" target="_blank" className={link(false)}><ExternalLink className="h-4 w-4" />Annuaire</a>
          <button onClick={logout} className={link(false)}><LogOut className="h-4 w-4" />Déconnexion</button>
        </nav>
      </div>
    </header>
  );
}
