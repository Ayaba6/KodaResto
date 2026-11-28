-- =====================================================================
-- KodaResto — position GPS du client pour les livraisons
-- À exécuter une fois dans Supabase > SQL Editor
-- =====================================================================

alter table public.orders
  add column if not exists delivery_lat double precision,
  add column if not exists delivery_lng double precision,
  add column if not exists delivery_accuracy integer; -- précision en mètres

-- Nouvelle version de create_order (avec la position)
drop function if exists public.create_order(uuid, text, text, text, text, text, text, jsonb);

create or replace function public.create_order(
  p_restaurant_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_order_type text,
  p_delivery_address text,
  p_note text,
  p_payment_method text,
  p_items jsonb,
  p_lat double precision default null,
  p_lng double precision default null,
  p_accuracy integer default null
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
  v_has_pos boolean := p_lat is not null and p_lng is not null
                       and p_lat between -90 and 90 and p_lng between -180 and 180;
begin
  select * into r from restaurants where id = p_restaurant_id;
  if not found or r.status <> 'active' then raise exception 'Restaurant indisponible'; end if;
  if not r.is_open then raise exception 'Le restaurant est fermé pour le moment'; end if;
  if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_customer_phone), '') = '' then
    raise exception 'Nom et téléphone obligatoires';
  end if;
  if p_order_type = 'delivery' then
    if not r.accepts_delivery then raise exception 'Ce restaurant ne livre pas'; end if;
    if coalesce(trim(p_delivery_address), '') = '' and not v_has_pos then
      raise exception 'Indiquez une adresse ou partagez votre position';
    end if;
    v_fee := r.delivery_fee;
  elsif p_order_type = 'pickup' then
    if not r.accepts_pickup then raise exception 'Retrait sur place indisponible'; end if;
    v_has_pos := false;
  else
    raise exception 'Type de commande invalide';
  end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'Panier vide'; end if;

  select id into v_menu_id from daily_menus
   where restaurant_id = r.id and menu_date = current_date and is_published;

  select coalesce(max(order_number), 0) + 1 into v_number from orders where restaurant_id = r.id;

  insert into orders (restaurant_id, order_number, customer_name, customer_phone, order_type,
                      delivery_address, note, payment_method, subtotal, delivery_fee, total,
                      delivery_lat, delivery_lng, delivery_accuracy)
  values (r.id, v_number, trim(p_customer_name), trim(p_customer_phone), p_order_type,
          nullif(trim(p_delivery_address), ''), nullif(trim(p_note), ''),
          coalesce(p_payment_method, 'especes'), 0, v_fee, 0,
          case when v_has_pos then p_lat end, case when v_has_pos then p_lng end,
          case when v_has_pos then p_accuracy end)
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

grant execute on function public.create_order(uuid, text, text, text, text, text, text, jsonb, double precision, double precision, integer) to anon, authenticated;

-- Espace livreur : ajoute la position aux courses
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
        'delivery_lat', o.delivery_lat, 'delivery_lng', o.delivery_lng, 'delivery_accuracy', o.delivery_accuracy,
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
