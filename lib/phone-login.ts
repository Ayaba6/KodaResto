/**
 * Connexion par téléphone + code PIN, sans fournisseur SMS :
 * chaque numéro correspond à une adresse technique interne (jamais affichée),
 * et le code PIN à 6 chiffres sert de mot de passe.
 */
export const PHONE_DOMAIN = 'tel.kodaresto.app';

/** Garde les chiffres ; un numéro burkinabè à 8 chiffres reçoit l'indicatif 226. */
export function normalizePhone(raw: string) {
  let d = (raw ?? '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 8) d = `226${d}`;
  return d;
}

export function phoneToEmail(raw: string) {
  return `${normalizePhone(raw)}@${PHONE_DOMAIN}`;
}

export function isPhoneAccount(email?: string | null) {
  return !!email && email.endsWith(`@${PHONE_DOMAIN}`);
}

/** Numéro lisible : +226 70 00 00 00 */
export function formatPhone(digits: string) {
  const d = digits.replace(/\D/g, '');
  if (d.startsWith('226') && d.length === 11) return `+226 ${d.slice(3).replace(/(\d{2})(?=\d)/g, '$1 ')}`;
  return `+${d}`;
}

/** Identifiant affiché d'un compte : numéro formaté ou email. */
export function loginLabel(email?: string | null) {
  if (!email) return '';
  return isPhoneAccount(email) ? formatPhone(email.split('@')[0]) : email;
}

export function randomPin() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export const isValidPin = (pin: string) => /^\d{6}$/.test(pin);
