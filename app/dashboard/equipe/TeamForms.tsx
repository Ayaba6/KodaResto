'use client';

import { useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { AlertCircle, KeyRound, Loader2, Trash2, UserPlus, X } from 'lucide-react';
import CredentialsCard from '@/components/CredentialsCard';
import { addMemberAction, removeMemberAction, resetMemberPinAction, type AddMemberResult, type ResetPinResult } from './actions';

function Submit({ children, className = 'btn-primary' }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button disabled={pending} className={className}>{pending ? <><Loader2 className="h-4 w-4 animate-spin" />Patientez</> : children}</button>;
}

export function AddMemberForm({ restaurantName, canAddManager }: { restaurantName: string; canAddManager: boolean }) {
  const [state, action] = useFormState<AddMemberResult | null, FormData>(addMemberAction, null);
  const done = state?.ok ? state : null;

  return (
    <div className="space-y-4">
      <form key={done ? done.login : 'nouveau'} action={action} className="card-pad grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_auto_auto_auto] lg:items-end">
        <div><label className="label" htmlFor="m-name">Nom</label><input id="m-name" name="full_name" required className="input" placeholder="Awa Ouédraogo" /></div>
        <div><label className="label" htmlFor="m-phone">Téléphone</label><input id="m-phone" name="phone" type="tel" inputMode="tel" required className="input" placeholder="70 00 00 00" /></div>
        <div>
          <label className="label" htmlFor="m-role">Rôle</label>
          <select id="m-role" name="role" className="input" defaultValue="staff" disabled={!canAddManager}>
            <option value="staff">Employé</option>
            {canAddManager && <option value="manager">Gérant</option>}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="m-pin">Code PIN</label>
          <input id="m-pin" name="pin" inputMode="numeric" pattern="\d{6}" maxLength={6} className="input num w-full tracking-widest placeholder:tracking-normal lg:w-32" placeholder="Auto" />
        </div>
        <Submit><UserPlus className="h-4 w-4" />Ajouter</Submit>
      </form>
      {state && !state.ok && <p className="flex items-center gap-2 text-sm text-red-700" role="alert"><AlertCircle className="h-4 w-4" />{state.error}</p>}
      {done && (
        <CredentialsCard name={restaurantName} ownerName={done.fullName} kind="phone" login={done.login} secret={done.pin} phone={done.phone}
          title={`Accès de ${done.fullName}`} signature={restaurantName}
          intro={`Votre accès ${done.role === 'manager' ? 'gérant' : 'employé'} KodaResto pour *${restaurantName}* est prêt.`} />
      )}
    </div>
  );
}

type MemberProps = { userId: string; name: string; phone: string; login: string; restaurantName: string; canRemove: boolean; isPhone: boolean };

export function MemberActions({ userId, name, phone, login, restaurantName, canRemove, isPhone }: MemberProps) {
  const [open, setOpen] = useState(false);
  const [state, action] = useFormState<ResetPinResult, FormData>(resetMemberPinAction, null);

  return (
    <>
      <div className="flex flex-wrap gap-1">
        {isPhone && (
          <button type="button" onClick={() => setOpen((v) => !v)} className="btn-outline btn-sm" aria-expanded={open}>
            {open ? <X className="h-3.5 w-3.5" /> : <KeyRound className="h-3.5 w-3.5" />}Nouveau code
          </button>
        )}
        {canRemove && (
          <form action={removeMemberAction} onSubmit={(e) => { if (!confirm(`Retirer ${name} de l’équipe ? Son accès sera supprimé.`)) e.preventDefault(); }}>
            <input type="hidden" name="user_id" value={userId} />
            <Submit className="btn btn-sm text-red-700 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" />Retirer</Submit>
          </form>
        )}
      </div>
      {open && (
        <div className="basis-full space-y-3">
          <form action={action} className="flex max-w-sm gap-2">
            <input type="hidden" name="user_id" value={userId} />
            <input name="pin" inputMode="numeric" pattern="\d{6}" maxLength={6} className="input num tracking-widest placeholder:tracking-normal" placeholder="Vide : code automatique" aria-label="Nouveau code PIN" />
            <Submit className="btn-outline">Définir</Submit>
          </form>
          {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
          {state?.pin && (
            <CredentialsCard name={restaurantName} ownerName={name} kind="phone" login={login} secret={state.pin} phone={phone || login}
              title={`Nouveau code de ${name}`} signature={restaurantName}
              intro={`Voici votre nouveau code PIN pour l’espace KodaResto de *${restaurantName}*.`} />
          )}
        </div>
      )}
    </>
  );
}
