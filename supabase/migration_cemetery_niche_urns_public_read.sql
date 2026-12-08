-- ─────────────────────────────────────────────────────────────────────────────
-- Let a family open the niche urn catalogue without signing in
--
-- Run in the Supabase SQL Editor, after migration_cemetery_niche_urns.sql.
-- Safe to re-run.
--
-- WHAT THIS EXPOSES, said plainly: after this runs, anyone who has the link
--   https://<the app>/urns
-- can read every row of cemetery.niche_urns — each urn's name, its price, and
-- how many fit a niche. The path is fixed, not a secret token, so treat the
-- page as published: assume it can be found, forwarded and indexed.
--
-- WHAT IT DOES NOT EXPOSE: nothing else moves. anon gains SELECT on this one
-- table and on no other, so quotes, contacts, properties, products, services
-- and the fee schedules stay exactly as locked as they were. The supplier and
-- the HMIS code are columns on this table and therefore readable — the web
-- page never shows them, but a reader who queries the API directly would see
-- them, so do not treat them as hidden. Everything here is already on the
-- printed price list a family is handed in the arrangement room.
--
-- TO UNDO, if the link should stop working:
--   revoke select on cemetery.niche_urns from anon;
--   drop policy if exists cem_read_public on cemetery.niche_urns;
-- ─────────────────────────────────────────────────────────────────────────────

-- Reading is governed by two separate gates and both have to open: the SQL
-- grant below, and the row-level policy under it. anon already has USAGE on
-- the cemetery schema (see cemetery_schema.sql), so only these two are new.
grant select on cemetery.niche_urns to anon;

drop policy if exists cem_read_public on cemetery.niche_urns;
create policy cem_read_public on cemetery.niche_urns
  for select to anon using (true);

-- The advisors' own policy is untouched and still does the work when someone
-- is signed in; this one only adds the signed-out case.

-- ─────────────────────────────────────────────────────────────────────────────
-- Check — anon may read the urns and nothing else in the schema.
-- Expect: niche_urns listed once, and no other cemetery table beside it.
-- ─────────────────────────────────────────────────────────────────────────────
select table_name, privilege_type
  from information_schema.role_table_grants
 where grantee = 'anon' and table_schema = 'cemetery'
 order by table_name, privilege_type;

-- Expect two rows: cem_read (authenticated) and cem_read_public (anon).
select polname as policy, roles.rolname as role, polcmd as command
  from pg_policy p
  join pg_class c on c.oid = p.polrelid
  join pg_namespace n on n.oid = c.relnamespace
  cross join lateral unnest(p.polroles) as r(oid)
  join pg_roles roles on roles.oid = r.oid
 where n.nspname = 'cemetery' and c.relname = 'niche_urns'
 order by policy;
