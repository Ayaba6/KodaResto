import type { Restaurant } from './types';

export const STATUS_BADGE: Record<Restaurant['status'], string> = {
  pending: 'badge-warn', active: 'badge-ok', suspended: 'badge-danger',
};
export const STATUS_LABEL: Record<Restaurant['status'], string> = { pending: 'En attente', active: 'Actif', suspended: 'Suspendu' };
export const PLAN_LABEL: Record<string, string> = { essai: 'Essai', mensuel: 'Mensuel', annuel: 'Annuel' };
