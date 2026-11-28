import { Bell, ClipboardList, MapPin, MessageCircle, Share2, Smartphone } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { waLink } from '@/lib/utils';

export const metadata = { title: 'Ajouter mon restaurant | KodaResto' };

export default function Inscription() {
  const contact = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP ?? '';
  const text = 'Bonjour Kodalink, je souhaite ajouter mon restaurant sur KodaResto.\nNom du restaurant :\nVille :\nTéléphone :';
  const features = [
    { icon: Share2, t: 'Menu du jour partagé en un clic', d: 'Composez le menu le matin, publiez-le et envoyez-le à vos clients sur WhatsApp.' },
    { icon: Bell, t: 'Commandes en direct', d: 'Chaque commande arrive avec une alerte sonore. Acceptez, préparez, servez.' },
    { icon: Smartphone, t: 'Livreurs sans application', d: 'Chaque livreur reçoit un lien personnel pour voir ses courses et les valider.' },
    { icon: MapPin, t: 'Visible dans l’annuaire', d: 'Les clients vous trouvent par ville, par cuisine et par menu du jour.' },
    { icon: ClipboardList, t: 'Carte complète', d: 'Catégories, photos, prix, plats épuisés : votre carte reste à jour.' },
  ];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_400px]">
        <div>
          <h1 className="font-condensed text-5xl font-bold leading-[0.95] sm:text-6xl">Votre restaurant sur KodaResto</h1>
          <p className="mt-5 max-w-xl text-lg text-ink-500">L’équipe Kodalink crée votre espace, vous envoie vos identifiants et vous accompagne pour la mise en route.</p>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2">
            {features.map((f) => (
              <li key={f.t} className="flex gap-3">
                <f.icon className="mt-0.5 h-5 w-5 shrink-0 text-bissap-600" />
                <div><p className="font-semibold">{f.t}</p><p className="mt-1 text-sm leading-relaxed text-ink-500">{f.d}</p></div>
              </li>
            ))}
          </ul>
        </div>
        <aside className="card-pad h-fit lg:sticky lg:top-24">
          <h2 className="section-title">Ouvrir votre espace</h2>
          <p className="mt-2 text-sm text-ink-500">Écrivez-nous avec le nom de votre restaurant, votre ville et votre numéro. Nous vous répondons rapidement.</p>
          {contact
            ? <a target="_blank" href={waLink(contact, text)} className="btn-success btn-lg mt-5 w-full"><MessageCircle className="h-4 w-4" />Écrire sur WhatsApp</a>
            : <p className="mt-5 rounded-md bg-warn-50 p-3 text-sm text-warn-700">Numéro de contact à configurer : NEXT_PUBLIC_CONTACT_WHATSAPP</p>}
        </aside>
      </main>
      <SiteFooter />
    </>
  );
}
