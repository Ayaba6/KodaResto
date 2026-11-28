-- =====================================================================
-- KodaResto — mise à jour « le super admin crée les restaurants »
-- À exécuter une fois dans Supabase > SQL Editor (après schema.sql)
-- =====================================================================

-- Génère un identifiant d'URL unique à partir du nom
create or replace function public.make_restaurant_slug(p_name text)
returns text language plpgsql set search_path = public as $$
declare v_base text; v_slug text; v_n int := 1;
begin
  v_base := trim(both '-' from regexp_replace(lower(
    translate(p_name, 'àâäáãéèêëíìîïóòôöõúùûüçñÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ', 'aaaaaeeeeiiiiooooouuuucnAAAEEEEIIOOUUUC')),
    '[^a-z0-9]+', '-', 'g'));
  if v_base = '' then v_base := 'restaurant'; end if;
  v_slug := v_base;
  while exists (select 1 from restaurants where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;
  return v_slug;
end $$;

-- Création d'un restaurant par le super admin (appelée côté serveur avec la clé service_role)
create or replace function public.admin_create_restaurant(
  p_owner uuid, p_name text, p_city text, p_phone text, p_cuisine text,
  p_address text, p_status text, p_plan text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_slug text;
begin
  v_slug := public.make_restaurant_slug(p_name);
  insert into restaurants (owner_id, name, slug, city, phone, whatsapp, cuisine, address, status, plan)
  values (p_owner, p_name, v_slug, p_city, p_phone, p_phone, nullif(p_cuisine, ''), nullif(p_address, ''),
          coalesce(p_status, 'active'), coalesce(p_plan, 'essai'))
  returning id into v_id;
  insert into restaurant_members (restaurant_id, user_id, role) values (v_id, p_owner, 'owner');
  return jsonb_build_object('id', v_id, 'slug', v_slug);
end $$;

-- Seul le serveur (clé service_role) peut appeler cette fonction
revoke all on function public.admin_create_restaurant(uuid, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.admin_create_restaurant(uuid, text, text, text, text, text, text, text) to service_role;

-- L'inscription libre des restaurants est fermée
revoke execute on function public.create_restaurant(text, text, text, text) from public, anon, authenticated;
