import type { OrderStatus } from './types';

export function fcfa(n: number | null | undefined) {
  return `${new Intl.NumberFormat('fr-FR').format(n ?? 0).replace(/ | /g, ' ')} FCFA`;
}

/** Date du jour au format AAAA-MM-JJ (UTC, comme la base de données). */
export function today() {
  return new Date().toISOString().slice(0, 10);
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  nouvelle: 'Reçue',
  acceptee: 'Acceptée',
  en_preparation: 'En préparation',
  prete: 'Prête',
  en_livraison: 'En livraison',
  livree: 'Livrée',
  annulee: 'Annulée',
};

export const STATUS_COLORS: Record<OrderStatus, string> = {
  nouvelle: 'badge-accent',
  acceptee: 'badge-neutral',
  en_preparation: 'badge-warn',
  prete: 'badge bg-ink-900 text-white ring-ink-900',
  en_livraison: 'badge bg-ink-100 text-ink-800 ring-ink-200',
  livree: 'badge-ok',
  annulee: 'badge bg-white text-ink-400 ring-ink-200 line-through',
};

/** Statut suivant dans le flux normal d'une commande. */
export function nextStatus(status: OrderStatus, type: 'delivery' | 'pickup'): OrderStatus | null {
  switch (status) {
    case 'nouvelle': return 'acceptee';
    case 'acceptee': return 'en_preparation';
    case 'en_preparation': return 'prete';
    case 'prete': return type === 'delivery' ? 'en_livraison' : 'livree';
    case 'en_livraison': return 'livree';
    default: return null;
  }
}

export function waLink(phone: string | null | undefined, text?: string) {
  const digits = (phone ?? '').replace(/[^0-9]/g, '');
  const withCountry = digits.length === 8 ? `226${digits}` : digits; // 8 chiffres = numéro burkinabè
  return `https://wa.me/${withCountry}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function siteUrl() {
  if (typeof window !== 'undefined') return window.location.origin;
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
}

export function errMsg(e: unknown) {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: string }).message);
  return 'Une erreur est survenue';
}

/** Lien Google Maps : itinéraire vers des coordonnées, sinon recherche par adresse. */
export function mapsLink(lat: number | null | undefined, lng: number | null | undefined, address?: string | null) {
  if (lat != null && lng != null) return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address ?? '')}`;
}
