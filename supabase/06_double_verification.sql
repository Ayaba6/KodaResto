-- =====================================================================
-- KodaResto — 06 : double vérification du super admin
-- À exécuter une fois dans Supabase > SQL Editor (sans risque de le relancer).
--
-- Si le super admin a activé une appli d'authentification (page Admin > Sécurité),
-- ses droits d'administration ne sont reconnus par la base qu'après la saisie
-- du code à 6 chiffres (session de niveau « aal2 »). Un mot de passe volé
-- ne suffit donc plus pour administrer la plateforme.
-- =====================================================================

create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select p.is_platform_admin from public.profiles p where p.id = auth.uid()), false)
     and (
       coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
       or not exists (
         select 1 from auth.mfa_factors f
         where f.user_id = auth.uid() and f.status = 'verified'
       )
     );
$$;

-- ---------------------------------------------------------------------
-- SECOURS : téléphone perdu ? Retirer la double vérification d'un compte
-- (remplacez l'email, puis exécutez seulement ces deux lignes) :
--
-- delete from auth.mfa_factors
--  where user_id = (select id from auth.users where email = 'admin@kodaresto.com');
-- ---------------------------------------------------------------------
