import Link from 'next/link';
import { Store } from 'lucide-react';
import { Logo } from './ui';

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-ink-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link href="/#restaurants" className="btn-ghost hidden sm:inline-flex">Restaurants</Link>
          <Link href="/connexion" className="btn-outline btn-sm sm:h-10 sm:px-4 sm:text-sm">Espace restaurant</Link>
          <Link href="/inscription" className="btn-primary hidden md:inline-flex"><Store className="h-4 w-4" />Ajouter mon restaurant</Link>
        </nav>
      </div>
    </header>
  );
}
