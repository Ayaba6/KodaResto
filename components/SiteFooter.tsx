import Link from 'next/link';
import { Logo } from './ui';
import InstallButton from './InstallButton';

/** Pied de page des pages clients. L'accès restaurateurs reste discret (« Espace pro »). */
export default function SiteFooter() {
  return (
    <footer className="border-t border-ink-100 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <Logo />
          <p className="mt-2 text-sm text-ink-500">Propulsé par <span className="font-medium text-ink-800">Kodalink</span></p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-600" aria-label="Liens utiles">
          <Link href="/#restaurants" className="hover:text-ink-900">Trouver un restaurant</Link>
          <Link href="/commander" className="hover:text-ink-900">Commander</Link>
          <Link href="/commander" className="hover:text-ink-900">Mes commandes</Link>
          <InstallButton className="inline-flex items-center gap-1.5 hover:text-ink-900" />
        </nav>
      </div>
      <div className="border-t border-ink-100">
        <div className="mx-auto flex max-w-6xl justify-end px-4 py-3 sm:px-6">
          <Link href="/connexion" className="text-xs text-ink-400 hover:text-ink-700">Espace pro</Link>
        </div>
      </div>
    </footer>
  );
}
