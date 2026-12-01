-- =====================================================================
-- KodaResto — 05 : rôles de l'équipe
-- À exécuter une fois dans Supabase > SQL Editor (sans risque de le relancer).
--
-- Gérant principal (owner) et gérant (manager) : accès complet.
-- Employé (staff) : lit tout, mais ne modifie que les commandes.
-- La carte, le menu du jour, les livreurs et les photos deviennent
-- réservés aux gérants.
-- =====================================================================

-- Carte : catégories
drop policy if exists "cat: ecriture" on public.menu_categories;
create policy "cat: ecriture" on public.menu_categories for all
  using (public.is_manager(restaurant_id)) with check (public.is_manager(restaurant_id));

-- Carte : plats
drop policy if exists "plat: ecriture" on public.menu_items;
create policy "plat: ecriture" on public.menu_items for all
  using (public.is_manager(restaurant_id)) with check (public.is_manager(restaurant_id));

-- Menu du jour
drop policy if exists "mdj: ecriture" on public.daily_menus;
create policy "mdj: ecriture" on public.daily_menus for all
  using (public.is_manager(restaurant_id)) with check (public.is_manager(restaurant_id));

drop policy if exists "mdj items: ecriture" on public.daily_menu_items;
create policy "mdj items: ecriture" on public.daily_menu_items for all
  using (exists (select 1 from public.daily_menus d where d.id = daily_menu_id and public.is_manager(d.restaurant_id)))
  with check (exists (select 1 from public.daily_menus d where d.id = daily_menu_id and public.is_manager(d.restaurant_id)));

-- Livreurs : toute l'équipe les voit (pour confier une course),
-- seuls les gérants les ajoutent, modifient ou suppriment.
drop policy if exists "livreurs: equipe" on public.drivers;
drop policy if exists "livreurs: lecture" on public.drivers;
drop policy if exists "livreurs: gestion" on public.drivers;
create policy "livreurs: lecture" on public.drivers for select
  using (public.is_member(restaurant_id));
create policy "livreurs: gestion" on public.drivers for all
  using (public.is_manager(restaurant_id)) with check (public.is_manager(restaurant_id));

-- Photos : envoi et suppression réservés aux gérants
drop policy if exists "images: envoi equipe" on storage.objects;
create policy "images: envoi equipe" on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and public.is_manager(((storage.foldername(name))[1])::uuid));

drop policy if exists "images: suppression equipe" on storage.objects;
create policy "images: suppression equipe" on storage.objects for delete to authenticated
  using (bucket_id = 'images' and public.is_manager(((storage.foldername(name))[1])::uuid));

-- Les commandes restent modifiables par toute l'équipe ("commandes: maj" inchangée).
