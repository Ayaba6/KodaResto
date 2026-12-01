/** Données du client gardées sur son téléphone (aucun compte nécessaire). */

export type Position = { lat: number; lng: number; accuracy: number };
export type CustomerInfo = { name: string; phone: string; address: string };
export type PastOrder = { code: string; number: number; restaurant: string; total: number; date: string };

const INFO_KEY = 'kodaresto-client';
const ORDERS_KEY = 'kodaresto-commandes';

export function loadCustomer(): CustomerInfo {
  try { return { name: '', phone: '', address: '', ...JSON.parse(localStorage.getItem(INFO_KEY) || '{}') }; }
  catch { return { name: '', phone: '', address: '' }; }
}

export function saveCustomer(info: CustomerInfo) {
  try { localStorage.setItem(INFO_KEY, JSON.stringify(info)); } catch { /* stockage indisponible */ }
}

export function loadOrders(): PastOrder[] {
  try { return JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]'); } catch { return []; }
}

export function rememberOrder(o: PastOrder) {
  try { localStorage.setItem(ORDERS_KEY, JSON.stringify([o, ...loadOrders().filter((x) => x.code !== o.code)].slice(0, 10))); }
  catch { /* stockage indisponible */ }
}

export const GEO_ERRORS: Record<number, string> = {
  1: 'Partage de position refusé. Autorisez-le dans les réglages du navigateur, ou écrivez votre adresse.',
  2: 'Position introuvable pour le moment. Écrivez votre adresse ou réessayez.',
  3: 'La localisation a pris trop de temps. Réessayez ou écrivez votre adresse.',
};

/** Demande la position GPS au navigateur. */
export function getPosition(): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) { reject({ code: 2 }); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) }),
      (e) => reject({ code: e.code }),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  });
}
