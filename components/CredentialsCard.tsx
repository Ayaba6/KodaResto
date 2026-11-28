'use client';

import { useState } from 'react';
import { Check, Copy, KeyRound, MessageCircle } from 'lucide-react';
import { siteUrl, waLink } from '@/lib/utils';

export default function CredentialsCard({ name, ownerName, email, password, phone, slug }:
  { name: string; ownerName: string; email: string; password: string; phone: string; slug?: string }) {
  const [copied, setCopied] = useState(false);
  const text = [
    `Bonjour ${ownerName},`,
    `Votre espace KodaResto pour *${name}* est prêt.`,
    '',
    `Connexion : ${siteUrl()}/connexion`,
    `Email : ${email}`,
    `Mot de passe : ${password}`,
    slug ? `\nVotre page client : ${siteUrl()}/r/${slug}` : '',
    '',
    'Commencez par ajouter vos plats dans « Carte », puis publiez votre menu du jour.',
    'L’équipe Kodalink',
  ].join('\n');

  return (
    <div className="overflow-hidden rounded-lg border border-ink-200">
      <div className="flex items-center gap-2 border-b border-ink-100 bg-ink-50 px-4 py-3 text-sm font-medium"><KeyRound className="h-4 w-4 text-ink-500" />Identifiants du gérant</div>
      <dl className="grid gap-2 px-4 py-4 text-sm">
        <div className="flex justify-between gap-4"><dt className="text-ink-500">Email</dt><dd className="font-medium">{email}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-ink-500">Mot de passe</dt><dd className="num font-semibold tracking-wide">{password}</dd></div>
      </dl>
      <p className="px-4 text-xs text-warn-700">Ce mot de passe ne sera plus affiché. Envoyez-le maintenant.</p>
      <div className="flex flex-wrap gap-2 p-4">
        <a target="_blank" href={waLink(phone, text)} className="btn-success"><MessageCircle className="h-4 w-4" />Envoyer sur WhatsApp</a>
        <button type="button" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))} className="btn-outline">
          {copied ? <><Check className="h-4 w-4" />Copié</> : <><Copy className="h-4 w-4" />Copier le message</>}
        </button>
      </div>
    </div>
  );
}
