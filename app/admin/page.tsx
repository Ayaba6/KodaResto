import Link from 'next/link';
import { ChevronRight, Plus, Receipt, Search, Store, TrendingUp, Wallet } from 'lucide-react';
import { checkAdmin } from './guard';
import { PageHeader, StatCard } from '@/components/ui';
import { fcfa } from '@/lib/utils';
import { PLAN_LABEL, STATUS_BADGE, STATUS_LABEL } from '@/lib/admin-labels';
import type { Restaurant } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function Admin({ searchParams }: { searchParams: { q?: string; statut?: string } }) {
  const { supabase, isAdmin } = await checkAdmin();
  if (!isAdmin) return null;
  const q = (searchParams.q ?? '').trim().toLowerCase();
  const statut = searchParams.statut ?? '';

  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  const [{ data }, { data: orders }] = await Promise.all([
    supabase.from('restaurants').select('*').order('created_at', { ascending: false }),
    supabase.from('orders').select('restaurant_id, total, status').gte('created_at', since),
  ]);
  const all = (data ?? []) as Restaurant[];
  const restaurants = all.filter((r) => (!statut || r.status === statut) && (!q || `${r.name} ${r.city} ${r.phone ?? ''}`.toLowerCase().includes(q)));

  const stats = new Map<string, { n: number; ca: number }>();
  (orders ?? []).forEach((o: { restaurant_id: string; total: number; status: string }) => {
    if (o.status === 'annulee') return;
    const s = stats.get(o.restaurant_id) ?? { n: 0, ca: 0 };
    s.n += 1; s.ca += o.total;
    stats.set(o.restaurant_id, s);
  });
  const totals = Array.from(stats.values()).reduce((a, x) => ({ n: a.n + x.n, ca: a.ca + x.ca }), { n: 0, ca: 0 });
  const activeCount = all.filter((r) => r.status === 'active').length;
  const tabs = [
    { v: '', label: 'Tous', n: all.length },
    { v: 'active', label: 'Actifs', n: activeCount },
    { v: 'pending', label: 'En attente', n: all.filter((r) => r.status === 'pending').length },
    { v: 'suspended', label: 'Suspendus', n: all.filter((r) => r.status === 'suspended').length },
  ];

  return (
    <>
      <PageHeader title="Restaurants" description="Créez les espaces des restaurants partenaires et suivez leur activité."
        actions={<Link href="/admin/nouveau" className="btn-primary"><Plus className="h-4 w-4" />Créer un restaurant</Link>} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={Store} label="Restaurants" value={String(all.length)} hint={`${activeCount} actif${activeCount > 1 ? 's' : ''}`} />
        <StatCard icon={Receipt} label="Commandes sur 30 jours" value={String(totals.n)} />
        <StatCard icon={Wallet} label="Volume sur 30 jours" value={fcfa(totals.ca)} />
        <StatCard icon={TrendingUp} label="Moyenne par restaurant actif" value={String(activeCount ? Math.round(totals.n / activeCount) : 0)} hint="commandes sur 30 jours" />
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <nav className="inline-flex rounded-md border border-ink-200 bg-white p-0.5" aria-label="Filtrer par statut">
          {tabs.map((t) => (
            <Link key={t.v} href={`/admin?statut=${t.v}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
              className={`rounded px-3 py-1.5 text-sm ${statut === t.v ? 'bg-ink-900 text-white' : 'text-ink-600 hover:text-ink-900'}`}>
              {t.label} <span className="num opacity-70">{t.n}</span>
            </Link>
          ))}
        </nav>
        <form className="relative">
          <input type="hidden" name="statut" value={statut} />
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input name="q" defaultValue={q} placeholder="Nom, ville, téléphone" className="input h-9 w-64 py-1 pl-9" aria-label="Rechercher" />
        </form>
      </div>

      {all.length === 0 ? (
        <div className="card mt-4 flex flex-col items-center px-6 py-14 text-center">
          <Store className="h-6 w-6 text-ink-300" />
          <p className="mt-3 font-medium">Aucun restaurant pour l’instant</p>
          <p className="mt-1 text-sm text-ink-500">Créez le premier espace et envoyez ses identifiants au gérant.</p>
          <Link href="/admin/nouveau" className="btn-primary mt-4"><Plus className="h-4 w-4" />Créer un restaurant</Link>
        </div>
      ) : (
        <div className="card mt-4 overflow-x-auto">
          <table className="table-base">
            <thead><tr><th>Restaurant</th><th>Ville</th><th>Téléphone</th><th>Formule</th><th>Statut</th><th className="text-right">Commandes 30 j</th><th className="text-right">Volume 30 j</th><th /></tr></thead>
            <tbody>
              {restaurants.map((r) => (
                <tr key={r.id} className="hover:bg-ink-50/50">
                  <td>
                    <Link href={`/admin/r/${r.id}`} className="font-medium hover:text-piment-700">{r.name}</Link>
                    <p className="num text-xs text-ink-400">Créé le {new Date(r.created_at).toLocaleDateString('fr-FR')}</p>
                  </td>
                  <td className="text-ink-600">{r.city}</td>
                  <td className="num text-ink-600">{r.phone}</td>
                  <td className="text-ink-600">{PLAN_LABEL[r.plan] ?? r.plan}</td>
                  <td><span className={STATUS_BADGE[r.status]}>{STATUS_LABEL[r.status]}</span></td>
                  <td className="num text-right">{stats.get(r.id)?.n ?? 0}</td>
                  <td className="num text-right">{fcfa(stats.get(r.id)?.ca ?? 0)}</td>
                  <td className="text-right"><Link href={`/admin/r/${r.id}`} className="icon-btn" aria-label={`Gérer ${r.name}`}><ChevronRight className="h-4 w-4" /></Link></td>
                </tr>
              ))}
              {restaurants.length === 0 && <tr><td colSpan={8} className="py-10 text-center text-ink-500">Aucun restaurant ne correspond à ce filtre.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
