'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { resetPasswordAction } from '@/app/admin/actions';
import CredentialsCard from './CredentialsCard';

function Btn() {
  const { pending } = useFormStatus();
  return <button disabled={pending} className="btn-outline">{pending ? 'Mise à jour…' : 'Définir'}</button>;
}

export default function ResetPasswordForm({ ownerId, email, ownerName, phone, name }:
  { ownerId: string; email: string; ownerName: string; phone: string; name: string }) {
  const [state, action] = useFormState(resetPasswordAction, null);
  return (
    <div className="space-y-3">
      <form action={action} className="flex gap-2">
        <input type="hidden" name="owner_id" value={ownerId} />
        <input name="password" minLength={6} className="input" placeholder="Vide : généré automatiquement" aria-label="Nouveau mot de passe" />
        <Btn />
      </form>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state?.password && <CredentialsCard name={name} ownerName={ownerName} email={email} password={state.password} phone={phone} />}
    </div>
  );
}
