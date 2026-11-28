'use client';

import Link from 'next/link';
import { useFormState, useFormStatus } from 'react-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { createRestaurantAction, type CreateResult } from '../actions';
import CredentialsCard from '@/components/CredentialsCard';
import { PageHeader } from '@/components/ui';

function Submit() {
  const { pending } = useFormStatus();
  return <button disabled={pending} className="btn-primary btn-lg">{pending ? <><Loader2 className="h-4 w-4 animate-spin" />Création en cours</> : 'Créer le restaurant'}</button>;
}

function Group({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-b border-ink-100 py-8 first:pt-0 lg:grid-cols-[240px_1fr]">
      <div><h2 className="section-title">{title}</h2><p className="mt-1 text-sm text-ink-500">{description}</p></div>
      <div className="card-pad grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export default function NouveauRestaurant() {
  const [state, action] = useFormState<CreateResult | null, FormData>(createRestaurantAction, null);

  if (state?.ok) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="card-pad space-y-5">
          <div className="flex gap-3">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-ok-600" />
            <div><h1 className="text-xl font-semibold">{state.name} est créé</h1><p className="text-sm text-ink-500">Le compte de {state.ownerName} est actif. Transmettez-lui ses identifiants.</p></div>
          </div>
          <CredentialsCard name={state.name} ownerName={state.ownerName} email={state.email} password={state.password} phone={state.phone} slug={state.slug} />
          <div className="flex flex-wrap gap-2 border-t border-ink-100 pt-5">
            <Link href={`/admin/r/${state.id}`} className="btn-dark">Gérer ce restaurant</Link>
            <a href="/admin/nouveau" className="btn-outline">Créer un autre restaurant</a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form action={action}>
      <Link href="/admin" className="btn-ghost btn-sm mb-3 -ml-3"><ArrowLeft className="h-4 w-4" />Restaurants</Link>
      <PageHeader title="Nouveau restaurant" description="Le compte du gérant est créé en même temps. Vous lui envoyez ensuite ses identifiants par WhatsApp." />

      <Group title="Restaurant" description="Les informations affichées dans l’annuaire. Le gérant pourra les compléter.">
        <div className="sm:col-span-2"><label className="label" htmlFor="name">Nom du restaurant</label><input id="name" name="name" required className="input" /></div>
        <div><label className="label" htmlFor="city">Ville</label><input id="city" name="city" required className="input" placeholder="Ouagadougou" /></div>
        <div><label className="label" htmlFor="address">Quartier et repère</label><input id="address" name="address" className="input" /></div>
        <div><label className="label" htmlFor="cuisine">Type de cuisine</label><input id="cuisine" name="cuisine" className="input" placeholder="Africaine, fast-food…" /></div>
        <div><label className="label" htmlFor="phone">Téléphone ou WhatsApp</label><input id="phone" name="phone" type="tel" required className="input" placeholder="70 00 00 00" /></div>
      </Group>

      <Group title="Abonnement" description="Un restaurant actif apparaît tout de suite dans l’annuaire.">
        <div><label className="label" htmlFor="status">Statut</label>
          <select id="status" name="status" defaultValue="active" className="input">
            <option value="active">Actif, visible</option><option value="pending">En attente, masqué</option>
          </select></div>
        <div><label className="label" htmlFor="plan">Formule</label>
          <select id="plan" name="plan" defaultValue="essai" className="input">
            <option value="essai">Essai</option><option value="mensuel">Mensuel</option><option value="annuel">Annuel</option>
          </select></div>
      </Group>

      <Group title="Gérant" description="La personne qui se connecte pour gérer le restaurant.">
        <div><label className="label" htmlFor="owner_name">Nom complet</label><input id="owner_name" name="owner_name" required className="input" /></div>
        <div><label className="label" htmlFor="email">Email de connexion</label><input id="email" name="email" type="email" required className="input" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="password">Mot de passe</label>
          <input id="password" name="password" minLength={6} className="input" placeholder="Laissez vide pour en générer un" />
          <p className="hint">Au moins 6 caractères. Le gérant pourra le communiquer à son équipe.</p></div>
      </Group>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-6">
        {state && !state.ok && <p className="mr-auto flex items-center gap-2 text-sm text-red-700"><AlertCircle className="h-4 w-4" />{state.error}</p>}
        <Link href="/admin" className="btn-ghost">Annuler</Link>
        <Submit />
      </div>
    </form>
  );
}
