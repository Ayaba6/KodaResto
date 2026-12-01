'use client';

import { useState } from 'react';
import { Check, Copy, KeyRound, MessageCircle } from 'lucide-react';
import { siteUrl, waLink } from '@/lib/utils';

type Props = {
  name: string;          // restaurant
  ownerName: string;     // personne qui reçoit les identifiants
  kind: 'phone' | 'email';
  login: string;         // numéro formaté ou email
  secret: string;        // code PIN ou mot de passe
  phone: string;         // numéro WhatsApp à qui envoyer
  slug?: string;
  title?: string;
  intro?: string;        // phrase d'accueil du message
  signature?: string;    // signature du message
};

/** Affiche des identifiants et permet de les envoyer par WhatsApp. */
export default function CredentialsCard({ name, ownerName, kind, login, secret, phone, slug, title = 'Identifiants du gérant', intro, signature = 'L’équipe Kodalink' }: Props) {
  const [copied, setCopied] = useState(false);
  const secretLabel = kind === 'phone' ? 'Code PIN' : 'Mot de passe';
  const text = [
    `Bonjour ${ownerName},`,
    intro ?? `Votre espace KodaResto pour *${name}* est prêt.`,
    '',
    `Connexion : ${siteUrl()}/pro`,
    `${kind === 'phone' ? 'Téléphone' : 'Email'} : ${login}`,
    `${secretLabel} : ${secret}`,
    slug ? `\nVotre page client : ${siteUrl()}/r/${slug}` : '',
    '',
    'Astuce : sur la page de connexion, installez l’appli « KodaResto Pro » sur votre téléphone.',
    signature,
  ].join('\n');

  return (
    <div className="overflow-hidden rounded-lg border border-ink-200">
      <div className="flex items-center gap-2 border-b border-ink-100 bg-ink-50 px-4 py-3 text-sm font-medium"><KeyRound className="h-4 w-4 text-ink-500" />{title}</div>
      <dl className="grid gap-2 px-4 py-4 text-sm">
        <div className="flex justify-between gap-4"><dt className="text-ink-500">{kind === 'phone' ? 'Téléphone' : 'Email'}</dt><dd className="num font-medium">{login}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-ink-500">{secretLabel}</dt><dd className="num text-base font-semibold tracking-[0.2em]">{secret}</dd></div>
      </dl>
      <p className="px-4 text-xs text-warn-700">Ce {secretLabel.toLowerCase()} ne sera plus affiché. Envoyez-le maintenant.</p>
      <div className="flex flex-wrap gap-2 p-4">
        <a target="_blank" href={waLink(phone, text)} className="btn-success"><MessageCircle className="h-4 w-4" />Envoyer sur WhatsApp</a>
        <button type="button" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))} className="btn-outline">
          {copied ? <><Check className="h-4 w-4" />Copié</> : <><Copy className="h-4 w-4" />Copier le message</>}
        </button>
      </div>
    </div>
  );
}
