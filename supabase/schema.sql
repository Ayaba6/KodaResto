-- =====================================================================
-- KodaResto — schéma Supabase complet
-- À exécuter en une fois dans Supabase > SQL Editor > New query > Run
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- PROFILS
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  is_platform_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- RESTAURANTS
-- ---------------------------------------------------------------------
create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text not null unique,
  description text,
  cuisine text,
  city text not null,
  address text,
  phone text,
  whatsapp text,
  logo_url text,
  cover_url text,
  opening_hours text,
  delivery_fee integer not null default 0,
  min_order integer not null default 0,
  accepts_delivery boolean not null default true,
  accepts_pickup boolean not null default true,
  is_open boolean not null default true,
  status text not null default 'pending' check (status in ('pending','active','suspended')),
  plan text not null default 'essai',
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_members (
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'staff' check (role in ('owner','manager','staff')),
  created_at timestamptz not null default now(),
  primary key (restaurant_id, user_id)
);

-- ---------------------------------------------------------------------
-- CARTE & MENU DU JOUR
-- ---------------------------------------------------------------------
create table if not exists public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  name text not null,
  position integer not null default 0
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  category_id uuid references public.menu_categories(id) on delete set null,
  name text not null,
  description text,
  price integer not null check (price >= 0),
  image_url text,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_menus (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  menu_date date not null default current_date,
  title text,
  note text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  unique (restaurant_id, menu_date)
);

create table if not exists public.daily_menu_items (
  daily_menu_id uuid not null references public.daily_menus(id) on delete cascade,
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  special_price integer check (special_price >= 0),
  quantity_available integer check (quantity_available >= 0),
  primary key (daily_menu_id, menu_item_id)
);

-- ---------------------------------------------------------------------
-- LIVREURS, COMMANDES
-- ---------------------------------------------------------------------
create table if not exists public.drivers (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  full_name text not null,
  phone text not null,
  access_token text not null unique default encode(gen_random_bytes(16), 'hex'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  order_number integer not null,
  tracking_code text not null unique default upper(encode(gen_random_bytes(5), 'hex')),
  customer_name text not null,
  customer_phone text not null,
  order_type text not null check (order_type in ('delivery','pickup')),
  delivery_address text,
  note text,
  status text not null default 'nouvelle'
    check (status in ('nouvelle','acceptee','en_preparation','prete','en_livraison','livree','annulee')),
  payment_method text not null default 'especes' check (payment_method in ('especes','mobile_money')),
  payment_status text not null default 'en_attente' check (payment_status in ('en_attente','paye')),
  subtotal integer not null,
  delivery_fee integer not null default 0,
  total integer not null,
  driver_id uuid references public.drivers(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  name text not null,
  unit_price integer not null,
  quantity integer not null check (quantity > 0),
  line_total integer not null
);

create index if not exists idx_orders_restaurant_created on public.orders (restaurant_id, created_at desc);
create index if not exists idx_menu_items_restaurant on public.menu_items (restaurant_id);
create index if not exists idx_restaurants_status_city on public.restaurants (status, city);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- FONCTIONS D'AIDE POUR LES DROITS
-- ---------------------------------------------------------------------
create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_platform_admin from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_member(rid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.restaurant_members where restaurant_id = rid and user_id = auth.uid());
$$;

create or replace function public.is_manager(rid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.restaurant_members
                 where restaurant_id = rid and user_id = auth.uid() and role in ('owner','manager'));
$$;

create or replace function public.restaurant_is_active(rid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.restaurants where id = rid and status = 'active');
$$;

-- ---------------------------------------------------------------------
-- RLS (sécurité ligne par ligne)
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.restaurants enable row level security;
alter table public.restaurant_members enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.daily_menus enable row level security;
alter table public.daily_menu_items enable row level security;
alter table public.drivers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- profils
drop policy if exists "profil: lecture" on public.profiles;
create policy "profil: lecture" on public.profiles for select using (id = auth.uid() or public.is_platform_admin());
drop policy if exists "profil: maj" on public.profiles;
create policy "profil: maj" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and is_platform_admin = (select p.is_platform_admin from public.profiles p where p.id = auth.uid()));

-- restaurants
drop policy if exists "resto: lecture" on public.restaurants;
create policy "resto: lecture" on public.restaurants for select
  using (status = 'active' or public.is_member(id) or public.is_platform_admin());
drop policy if exists "resto: maj gerant" on public.restaurants;
create policy "resto: maj gerant" on public.restaurants for update
  using (public.is_manager(id) or public.is_platform_admin());

-- empêcher un gérant de s'auto-activer : seul l'admin change status/plan
create or replace function public.protect_restaurant_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() est nul quand on passe par le SQL Editor : on laisse faire
  if auth.uid() is not null and not public.is_platform_admin() then
    new.status := old.status;
    new.plan := old.plan;
    new.owner_id := old.owner_id;
  end if;
  return new;
end $$;
drop trigger if exists restaurants_protect on public.restaurants;
create trigger restaurants_protect before update on public.restaurants
  for each row execute function public.protect_restaurant_status();

-- membres
drop policy if exists "membres: lecture" on public.restaurant_members;
create policy "membres: lecture" on public.restaurant_members for select
  using (user_id = auth.uid() or public.is_manager(restaurant_id) or public.is_platform_admin());

-- catégories & plats : lecture publique si resto actif, écriture par l'équipe
drop policy if exists "cat: lecture" on public.menu_categories;
create policy "cat: lecture" on public.menu_categories for select
  using (public.restaurant_is_active(restaurant_id) or public.is_member(restaurant_id));
drop policy if exists "cat: ecriture" on public.menu_categories;
create policy "cat: ecriture" on public.menu_categories for all
  using (public.is_member(restaurant_id)) with check (public.is_member(restaurant_id));

drop policy if exists "plat: lecture" on public.menu_items;
create policy "plat: lecture" on public.menu_items for select
  using (public.restaurant_is_active(restaurant_id) or public.is_member(restaurant_id));
drop policy if exists "plat: ecriture" on public.menu_items;
create policy "plat: ecriture" on public.menu_items for all
  using (public.is_member(restaurant_id)) with check (public.is_member(restaurant_id));

-- menu du jour
drop policy if exists "mdj: lecture" on public.daily_menus;
create policy "mdj: lecture" on public.daily_menus for select
  using ((is_published and public.restaurant_is_active(restaurant_id)) or public.is_member(restaurant_id));
drop policy if exists "mdj: ecriture" on public.daily_menus;
create policy "mdj: ecriture" on public.daily_menus for all
  using (public.is_member(restaurant_id)) with check (public.is_member(restaurant_id));

drop policy if exists "mdj items: lecture" on public.daily_menu_items;
create policy "mdj items: lecture" on public.daily_menu_items for select using (
  exists (select 1 from public.daily_menus d where d.id = daily_menu_id
          and ((d.is_published and public.restaurant_is_active(d.restaurant_id)) or public.is_member(d.restaurant_id))));
drop policy if exists "mdj items: ecriture" on public.daily_menu_items;
create policy "mdj items: ecriture" on public.daily_menu_items for all
  using (exists (select 1 from public.daily_menus d where d.id = daily_menu_id and public.is_member(d.restaurant_id)))
  with check (exists (select 1 from public.daily_menus d where d.id = daily_menu_id and public.is_member(d.restaurant_id)));

-- livreurs : équipe uniquement
drop policy if exists "livreurs: equipe" on public.drivers;
create policy "livreurs: equipe" on public.drivers for all
  using (public.is_member(restaurant_id)) with check (public.is_member(restaurant_id));

-- commandes : équipe uniquement (les clients passent par les fonctions RPC)
drop policy if exists "commandes: lecture" on public.orders;
create policy "commandes: lecture" on public.orders for select
  using (public.is_member(restaurant_id) or public.is_platform_admin());
drop policy if exists "commandes: maj" on public.orders;
create policy "commandes: maj" on public.orders for update using (public.is_member(restaurant_id));

drop policy if exists "lignes: lecture" on public.order_items;
create policy "lignes: lecture" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (public.is_member(o.restaurant_id) or public.is_platform_admin())));

-- ---------------------------------------------------------------------
-- FONCTIONS RPC
-- ---------------------------------------------------------------------

-- Création d'un restaurant par un utilisateur connecté
create or replace function public.create_restaurant(
  p_name text, p_city text, p_phone text, p_cuisine text default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_base text;
  v_slug text;
  v_n int := 1;
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if exists (select 1 from restaurant_members where user_id = auth.uid() and role = 'owner') then
    raise exception 'Vous avez déjà un restaurant';
  end if;

  v_base := trim(both '-' from regexp_replace(lower(
    translate(p_name, 'àâäáãéèêëíìîïóòôöõúùûüçñÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ', 'aaaaaeeeeiiiiooooouuuucnAAAEEEEIIOOUUUC')),
    '[^a-z0-9]+', '-', 'g'));
  if v_base = '' then v_base := 'restaurant'; end if;
  v_slug := v_base;
  while exists (select 1 from restaurants where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;

  insert into restaurants (owner_id, name, slug, city, phone, whatsapp, cuisine)
  values (auth.uid(), p_name, v_slug, p_city, p_phone, p_phone, p_cuisine)
  returning id into v_id;

  insert into restaurant_members (restaurant_id, user_id, role) values (v_id, auth.uid(), 'owner');
  return v_id;
end $$;

-- Passer une commande (client anonyme). Les prix sont recalculés côté serveur.
create or replace function public.create_order(
  p_restaurant_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_order_type text,
  p_delivery_address text,
  p_note text,
  p_payment_method text,
  p_items jsonb  -- [{ "id": "<menu_item_id>", "qty": 2 }, ...]
) returns text language plpgsql security definer set search_path = public as $$
declare
  r restaurants%rowtype;
  v_menu_id uuid;
  v_order_id uuid;
  v_code text;
  v_number int;
  v_subtotal int := 0;
  v_fee int := 0;
  it jsonb;
  m menu_items%rowtype;
  v_qty int;
  v_price int;
  v_stock int;
begin
  select * into r from restaurants where id = p_restaurant_id;
  if not found or r.status <> 'active' then raise exception 'Restaurant indisponible'; end if;
  if not r.is_open then raise exception 'Le restaurant est fermé pour le moment'; end if;
  if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_customer_phone), '') = '' then
    raise exception 'Nom et téléphone obligatoires';
  end if;
  if p_order_type = 'delivery' then
    if not r.accepts_delivery then raise exception 'Ce restaurant ne livre pas'; end if;
    if coalesce(trim(p_delivery_address), '') = '' then raise exception 'Adresse de livraison obligatoire'; end if;
    v_fee := r.delivery_fee;
  elsif p_order_type = 'pickup' then
    if not r.accepts_pickup then raise exception 'Retrait sur place indisponible'; end if;
  else
    raise exception 'Type de commande invalide';
  end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'Panier vide'; end if;

  select id into v_menu_id from daily_menus
   where restaurant_id = r.id and menu_date = current_date and is_published;

  select coalesce(max(order_number), 0) + 1 into v_number from orders where restaurant_id = r.id;

  insert into orders (restaurant_id, order_number, customer_name, customer_phone, order_type,
                      delivery_address, note, payment_method, subtotal, delivery_fee, total)
  values (r.id, v_number, trim(p_customer_name), trim(p_customer_phone), p_order_type,
          nullif(trim(p_delivery_address), ''), nullif(trim(p_note), ''),
          coalesce(p_payment_method, 'especes'), 0, v_fee, 0)
  returning id, tracking_code into v_order_id, v_code;

  for it in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, least(50, (it->>'qty')::int));
    select * into m from menu_items where id = (it->>'id')::uuid and restaurant_id = r.id;
    if not found then raise exception 'Plat introuvable'; end if;
    if not m.is_available then raise exception '« % » n''est plus disponible', m.name; end if;

    v_price := m.price;
    if v_menu_id is not null then
      select coalesce(special_price, m.price), quantity_available into v_price, v_stock
        from daily_menu_items where daily_menu_id = v_menu_id and menu_item_id = m.id;
      if not found then v_price := m.price; v_stock := null; end if;
      if v_stock is not null then
        if v_stock < v_qty then raise exception 'Plus que % portion(s) de « % »', v_stock, m.name; end if;
        update daily_menu_items set quantity_available = quantity_available - v_qty
         where daily_menu_id = v_menu_id and menu_item_id = m.id;
      end if;
    end if;

    insert into order_items (order_id, menu_item_id, name, unit_price, quantity, line_total)
    values (v_order_id, m.id, m.name, v_price, v_qty, v_price * v_qty);
    v_subtotal := v_subtotal + v_price * v_qty;
  end loop;

  if v_subtotal < r.min_order then
    raise exception 'Commande minimum : % FCFA', r.min_order;
  end if;

  update orders set subtotal = v_subtotal, total = v_subtotal + v_fee where id = v_order_id;
  return v_code;
end $$;

-- Suivi de commande par le client (code de suivi)
create or replace function public.get_order_by_code(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'order', to_jsonb(o) - 'driver_id' - 'restaurant_id',
    'restaurant', jsonb_build_object('name', r.name, 'slug', r.slug, 'phone', r.phone, 'whatsapp', r.whatsapp, 'address', r.address),
    'driver', case when d.id is null then null else jsonb_build_object('full_name', d.full_name, 'phone', d.phone) end,
    'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'quantity', i.quantity, 'unit_price', i.unit_price, 'line_total', i.line_total))
                       from order_items i where i.order_id = o.id), '[]'::jsonb)
  )
  from orders o
  join restaurants r on r.id = o.restaurant_id
  left join drivers d on d.id = o.driver_id
  where o.tracking_code = upper(trim(p_code));
$$;

-- Espace livreur (lien secret, sans compte)
create or replace function public.driver_get_orders(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select case when d.id is null then null else jsonb_build_object(
    'driver', jsonb_build_object('full_name', d.full_name),
    'restaurant', jsonb_build_object('name', r.name, 'address', r.address, 'phone', r.phone),
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', o.id, 'order_number', o.order_number, 'status', o.status,
        'customer_name', o.customer_name, 'customer_phone', o.customer_phone,
        'delivery_address', o.delivery_address, 'note', o.note, 'total', o.total,
        'payment_status', o.payment_status, 'created_at', o.created_at,
        'items', (select jsonb_agg(jsonb_build_object('name', i.name, 'quantity', i.quantity)) from order_items i where i.order_id = o.id)
      ) order by o.created_at)
      from orders o
      where o.driver_id = d.id
        and (o.status in ('prete','en_livraison') or (o.status = 'livree' and o.updated_at > now() - interval '12 hours'))
    ), '[]'::jsonb)
  ) end
  from drivers d join restaurants r on r.id = d.restaurant_id
  where d.access_token = p_token and d.is_active;
$$;

create or replace function public.driver_update_order(p_token text, p_order_id uuid, p_status text, p_paid boolean default false)
returns void language plpgsql security definer set search_path = public as $$
declare v_driver uuid;
begin
  select id into v_driver from drivers where access_token = p_token and is_active;
  if v_driver is null then raise exception 'Lien livreur invalide'; end if;
  if p_status not in ('en_livraison','livree') then raise exception 'Statut non autorisé'; end if;
  update orders
     set status = p_status,
         payment_status = case when p_paid then 'paye' else payment_status end
   where id = p_order_id and driver_id = v_driver;
  if not found then raise exception 'Commande introuvable'; end if;
end $$;

grant execute on function public.create_order(uuid, text, text, text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.get_order_by_code(text) to anon, authenticated;
grant execute on function public.driver_get_orders(text) to anon, authenticated;
grant execute on function public.driver_update_order(text, uuid, text, boolean) to anon, authenticated;
grant execute on function public.create_restaurant(text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- TEMPS RÉEL (nouvelles commandes en direct dans le tableau de bord)
-- ---------------------------------------------------------------------
do $$ begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- STOCKAGE DES IMAGES (logos, photos de plats)
-- Les fichiers sont rangés dans un dossier portant l'id du restaurant.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('images', 'images', true)
  on conflict (id) do nothing;

drop policy if exists "images: lecture publique" on storage.objects;
create policy "images: lecture publique" on storage.objects for select using (bucket_id = 'images');

drop policy if exists "images: envoi equipe" on storage.objects;
create policy "images: envoi equipe" on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and public.is_member(((storage.foldername(name))[1])::uuid));

drop policy if exists "images: suppression equipe" on storage.objects;
create policy "images: suppression equipe" on storage.objects for delete to authenticated
  using (bucket_id = 'images' and public.is_member(((storage.foldername(name))[1])::uuid));

-- ---------------------------------------------------------------------
-- DEVENIR SUPER-ADMIN DE LA PLATEFORME (à lancer une fois, avec ton email)
-- update public.profiles set is_platform_admin = true
--  where id = (select id from auth.users where email = 'ton-email@exemple.com');
-- ---------------------------------------------------------------------
