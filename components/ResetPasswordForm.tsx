'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { resetPasswordAction } from '@/app/admin/actions';
import CredentialsCard from './CredentialsCard';
import { isPhoneAccount, loginLabel } from '@/lib/phone-login';

function Btn() {
  const { pending } = useFormStatus();
  return <button disabled={pending} className="btn-outline">{pending ? 'Mise à jour…' : 'Définir'}</button>;
}

export default function ResetPasswordForm({ ownerId, email, ownerName, phone, name }:
  { ownerId: string; email: string; ownerName: string; phone: string; name: string }) {
  const [state, action] = useFormState(resetPasswordAction, null);
  const isPhone = isPhoneAccount(email);
  return (
    <div className="space-y-3">
      <form action={action} className="flex gap-2">
        <input type="hidden" name="owner_id" value={ownerId} />
        {isPhone
          ? <input name="password" inputMode="numeric" pattern="\d{6}" maxLength={6} className="input num tracking-widest placeholder:tracking-normal" placeholder="Vide : code PIN automatique" aria-label="Nouveau code PIN" />
          : <input name="password" minLength={6} className="input" placeholder="Vide : généré automatiquement" aria-label="Nouveau mot de passe" />}
        <Btn />
      </form>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state?.password && (
        <CredentialsCard name={name} ownerName={ownerName} kind={isPhone ? 'phone' : 'email'} login={loginLabel(email)} secret={state.password} phone={phone}
          intro={`Voici votre nouveau ${isPhone ? 'code PIN' : 'mot de passe'} pour l’espace KodaResto de *${name}*.`} />
      )}
    </div>
  );
}
