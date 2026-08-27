-- RLS policies only restrict *which rows* a role can see/touch; Postgres
-- still requires a base GRANT before a role can attempt the operation at
-- all. Supabase's local/hosted Postgres does not auto-grant SELECT/INSERT/
-- UPDATE/DELETE to anon/authenticated/service_role on tables created
-- outside its own tooling (e.g. via a plain Prisma migration), so every
-- table created so far was unreachable through PostgREST and Realtime
-- despite having RLS policies and despite service_role having BYPASSRLS
-- (bypassing RLS does not bypass the base GRANT check). Grant the base
-- privileges here; RLS continues to do the actual row-level restriction
-- for anon/authenticated.
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated, service_role;
