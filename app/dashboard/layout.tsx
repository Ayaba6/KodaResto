import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Clock, ShieldCheck, Store, XCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { RestaurantProvider } from '@/components/RestaurantContext';
import DashboardNav from '@/components/DashboardNav';
import RoleGate from '@/components/RoleGate';
import { Logo, Notice } from '@/components/ui';
import type { Restaurant } from '@/lib/types';
import { proMetadata } from '@/lib/pro-meta';

export const dynamic = 'force-dynamic';
export const metadata = proMetadata;

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/connexion');

  const [{ data: member, error: e1 }, { data: adminFlag, error: e2 }] = await Promise.all([
    supabase.from('restaurant_members').select('role, restaurants(*)').eq('user_id', user.id).limit(1).maybeSingle(),
    supabase.rpc('is_platform_admin'),
  ]);
  if (e1) console.error('[dashboard] restaurant_members :', e1.message);
  if (e2) console.error('[dashboard] is_platform_admin :', e2.message);

  // Compte super admin : la fonction SQL répond « non » tant que la double vérification
  // n'est pas faite, on lit donc aussi le drapeau du profil pour l'envoyer vers /admin.
  const { data: profile } = adminFlag === true ? { data: null }
    : await supabase.from('profiles').select('is_platform_admin').eq('id', user.id).maybeSingle();
  const isAdmin = adminFlag === true || (profile as { is_platform_admin?: boolean } | null)?.is_platform_admin === true;
  const restaurant = (member as unknown as { restaurants: Restaurant } | null)?.restaurants;
  const role = (member as { role?: string } | null)?.role ?? 'staff';

  if (!member || !restaurant) {
    // Super admin sans restaurant : directement vers l'administration
    // (sans risque de boucle : /admin ne redirige jamais vers /dashboard)
    if (isAdmin) redirect('/admin');
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-8 p-6">
        <Logo />
        <div className="card-pad w-full max-w-md text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-ink-50 text-ink-500">
            {isAdmin ? <ShieldCheck className="h-5 w-5" /> : <Store className="h-5 w-5" />}
          </span>
          {isAdmin ? (
            <>
              <h1 className="mt-4 text-lg font-semibold">Compte super admin</h1>
              <p className="mt-1 text-sm text-ink-500">Ce compte gère la plateforme et n’a pas de restaurant à lui.</p>
              <a href="/admin" className="btn-primary mt-5 w-full">Ouvrir l’administration</a>
            </>
          ) : (
            <>
              <h1 className="mt-4 text-lg font-semibold">Aucun restaurant associé</h1>
              <p className="mt-1 text-sm text-ink-500">Votre compte n’est rattaché à aucun restaurant. L’équipe Kodalink peut activer votre espace.</p>
              <Link href="/inscription" className="btn-primary mt-5 w-full">Contacter Kodalink</Link>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <RestaurantProvider restaurant={restaurant} role={role}>
      <div className="min-h-screen md:flex">
        <DashboardNav restaurantId={restaurant.id} name={restaurant.name} slug={restaurant.slug} isAdmin={isAdmin} isOpen={restaurant.is_open} role={role} />
        <main className="min-w-0 flex-1 px-4 pb-28 pt-5 sm:px-6 md:px-10 md:py-8">
          <div className="mx-auto max-w-6xl">
            {restaurant.status === 'pending' && (
              <div className="mb-6"><Notice tone="warn" icon={Clock}>Votre restaurant est <b>en attente d’activation</b>. Préparez votre carte et votre menu du jour : il apparaîtra dans l’annuaire dès son activation.</Notice></div>
            )}
            {restaurant.status === 'suspended' && (
              <div className="mb-6"><Notice tone="danger" icon={XCircle}>Votre compte est suspendu et n’apparaît plus dans l’annuaire. Contactez Kodalink pour le réactiver.</Notice></div>
            )}
            <RoleGate role={role}>{children}</RoleGate>
          </div>
        </main>
      </div>
    </RestaurantProvider>
  );
}
