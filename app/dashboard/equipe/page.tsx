import { Lock, Users } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getMembership, isManagerRole, ROLE_HINT, ROLE_LABEL, type Role } from '@/lib/team';
import { isPhoneAccount, loginLabel } from '@/lib/phone-login';
import { EmptyState, Notice, PageHeader } from '@/components/ui';
import { AddMemberForm, MemberActions } from './TeamForms';

export const dynamic = 'force-dynamic';

const AVATAR: Record<Role, string> = {
  owner: 'bg-ink-900 text-mangue-400',
  manager: 'bg-piment-600 text-white',
  staff: 'bg-mangue-400 text-ink-900',
};
const BADGE: Record<Role, string> = { owner: 'badge-neutral', manager: 'badge-accent', staff: 'badge-ok' };

const initials = (name: string) => name.split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '?';
const since = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : null);

export default async function Equipe() {
  const me = await getMembership();
  if (!me || !isManagerRole(me.role)) {
    return (
      <>
        <PageHeader title="Équipe" />
        <Notice tone="warn" icon={Lock}>Cette page est réservée aux gérants du restaurant.</Notice>
      </>
    );
  }

  const admin = createAdminClient();
  const { data: rows } = await admin.from('restaurant_members')
    .select('user_id, role, created_at').eq('restaurant_id', me.restaurantId).order('created_at');

  const members = await Promise.all(((rows ?? []) as { user_id: string; role: Role; created_at: string }[]).map(async (m) => {
    const { data } = await admin.auth.admin.getUserById(m.user_id);
    const u = data?.user;
    const meta = (u?.user_metadata ?? {}) as { full_name?: string; phone?: string };
    return {
      ...m,
      name: meta.full_name || 'Sans nom',
      phone: meta.phone ?? '',
      login: loginLabel(u?.email),
      isPhone: isPhoneAccount(u?.email),
      lastSignIn: since(u?.last_sign_in_at),
    };
  }));
  const order: Record<Role, number> = { owner: 0, manager: 1, staff: 2 };
  members.sort((a, b) => order[a.role] - order[b.role]);

  return (
    <>
      <PageHeader title="Équipe"
        description="Chaque personne a son propre accès par téléphone et code PIN. Les employés ne voient que les commandes." />

      <AddMemberForm restaurantName={me.restaurantName} canAddManager={me.role === 'owner'} />

      <div className="mb-3 mt-8 flex items-center justify-between">
        <h2 className="font-semibold">Membres <span className="num text-ink-400">({members.length})</span></h2>
      </div>
      {members.length === 0 ? (
        <EmptyState icon={Users} title="Personne pour l’instant" text="Ajoutez vos serveurs et caissiers pour qu’ils suivent les commandes." />
      ) : (
        <ul className="card divide-y divide-ink-100">
          {members.map((m) => {
            const self = m.user_id === me.user.id;
            const canManage = !self && m.role !== 'owner' && (m.role === 'staff' || me.role === 'owner');
            return (
              <li key={m.user_id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${AVATAR[m.role]}`}>{initials(m.name)}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {m.name}{self && <span className="text-ink-400"> (vous)</span>}
                    <span className={`${BADGE[m.role]} ml-2 align-middle`}>{ROLE_LABEL[m.role]}</span>
                  </p>
                  <p className="num text-sm text-ink-500">{m.login}</p>
                  <p className="text-xs text-ink-400">{ROLE_HINT[m.role]}{m.lastSignIn ? ` Dernière connexion : ${m.lastSignIn}.` : ' Jamais connecté.'}</p>
                </div>
                {(canManage || self) && (
                  <MemberActions userId={m.user_id} name={m.name} phone={m.phone} login={m.login}
                    restaurantName={me.restaurantName} canRemove={canManage} isPhone={m.isPhone} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
