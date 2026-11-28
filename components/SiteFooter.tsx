import Link from 'next/link';
import { Logo } from './ui';
import InstallButton from './InstallButton';

export default function SiteFooter() {
  return (
    <footer className="border-t border-ink-100 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <Logo />
          <p className="mt-2 text-sm text-ink-500">Propulsé par <span className="font-medium text-ink-800">Kodalink</span></p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-600">
          <Link href="/#restaurants" className="hover:text-ink-900">Trouver un restaurant</Link>
          <Link href="/inscription" className="hover:text-ink-900">Ajouter mon restaurant</Link>
          <Link href="/connexion" className="hover:text-ink-900">Espace restaurant</Link>
          <InstallButton className="inline-flex items-center gap-1.5 hover:text-ink-900" />
        </nav>
      </div>
    </footer>
  );
}
