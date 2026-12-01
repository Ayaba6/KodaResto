'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

/** Pages ouvertes aux employés (rôle « staff »). Le reste est réservé aux gérants. */
export const STAFF_PATHS = ['/dashboard/commandes'];

export const staffCanOpen = (path: string) => STAFF_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

/**
 * Redirige un employé vers les commandes s'il ouvre une page de gestion.
 * Confort d'affichage seulement : la vraie protection est faite par la base (RLS).
 */
export default function RoleGate({ role, children }: { role: string; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const allowed = role !== 'staff' || staffCanOpen(path);
  useEffect(() => { if (!allowed) router.replace(STAFF_PATHS[0]); }, [allowed, router]);
  if (!allowed) return null;
  return <>{children}</>;
}
