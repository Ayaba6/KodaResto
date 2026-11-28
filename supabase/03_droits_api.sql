-- =====================================================================
-- KodaResto — droits d'accès de l'API (à exécuter une fois dans le SQL Editor)
-- Nécessaire quand l'option « exposer automatiquement les nouvelles tables »
-- est désactivée sur le projet Supabase. La sécurité ligne par ligne (RLS)
-- reste active : ces droits n'ouvrent que ce que les règles RLS autorisent.
-- =====================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Visiteurs non connectés : lecture de l'annuaire, des cartes et des menus du jour
grant select on public.restaurants, public.menu_categories, public.menu_items,
                public.daily_menus, public.daily_menu_items to anon;

-- Utilisateurs connectés (gérants, équipe, admin)
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Serveur (clé service_role, utilisée par l'interface super admin)
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;

-- Pour les tables créées plus tard
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
