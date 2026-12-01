import Link from 'next/link';
import { Receipt, ShoppingBag } from 'lucide-react';
import { Logo } from './ui';

/** En-tête des pages clients : uniquement ce qui sert à commander. */
export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-ink-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Navigation">
          <Link href="/#restaurants" className="btn-ghost hidden sm:inline-flex">Restaurants</Link>
          <Link href="/commander" className="icon-btn border border-ink-200 sm:hidden" aria-label="Mes commandes"><Receipt className="h-4 w-4" /></Link>
          <Link href="/commander" className="btn-ghost hidden sm:inline-flex">Mes commandes</Link>
          <Link href="/commander" className="btn-primary btn-sm h-9 sm:h-10 sm:px-4 sm:text-sm"><ShoppingBag className="h-4 w-4" />Commander</Link>
        </nav>
      </div>
    </header>
  );
}
