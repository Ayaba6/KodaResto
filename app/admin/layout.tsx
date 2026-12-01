import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import AdminNav from '@/components/AdminNav';
import { Logo } from '@/components/ui';
import MfaGate from '@/components/MfaGate';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { checkAdmin } from './guard';
import { proMetadata } from '@/lib/pro-meta';

export const dynamic = 'force-dynamic';
export const metadata = proMetadata;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Double vérification : si le compte a une appli d'authentification, le code est
  // demandé avant tout (la base refuse les droits admin tant qu'il n'est pas saisi).
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/connexion?next=/admin');
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') return <MfaGate />;

  const { isAdmin } = await checkAdmin();

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-8 p-6">
        <Logo />
        <div className="card-pad w-full max-w-md text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-700"><ShieldAlert className="h-5 w-5" /></span>
          <h1 className="mt-4 text-lg font-semibold">Accès réservé à l’administration</h1>
          <p className="mt-1 text-sm text-ink-500">Ce compte n’a pas les droits de gestion de la plateforme.</p>
          <Link href="/dashboard" className="btn-outline mt-5 w-full">Aller à mon espace restaurant</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <AdminNav />
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 md:py-8">{children}</main>
    </div>
  );
}
