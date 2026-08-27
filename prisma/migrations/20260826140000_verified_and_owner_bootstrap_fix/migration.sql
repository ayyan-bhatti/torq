-- Verified badge, plus a repair to the new-user trigger.
--
-- The previous migration (full_name/onboarding) rewrote handle_new_user and, in
-- doing so, silently dropped the owner bootstrap that the roles migration had
-- installed. Restored here alongside the verified column so the two concerns
-- can never drift apart again.

alter table public.users add column if not exists verified boolean not null default false;

-- The sole owner. Applied as a backfill for the existing account and, below,
-- inside the trigger for the case where the account is created later.
update public.users set role = 'owner' where email = 'ayyanjpf@gmail.com';
update public.users set verified = true where role = 'owner';

-- full_name is ordinary profile data, so it joins the columns `authenticated`
-- may edit. role, verified, suspended_at and onboarded_at stay off this list:
-- they are writable only by the app server (table owner) and service_role,
-- which is what stops a signed-in user granting themselves a badge or the
-- owner role straight through PostgREST with the public anon key.
grant update ("full_name") on public.users to authenticated;

-- -----------------------------------------------------------------------------
-- handle_new_user — the union of every rule that must hold at signup:
--   * email/password signups carry a validated username and are onboarded
--   * OAuth signups get a collision-free placeholder and go to /welcome
--   * the owner email always lands as owner, verified, whenever it signs up
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta_username text;
  meta_full_name text;
  candidate text;
  attempt int := 0;
  assigned_role user_role;
  assigned_verified boolean;
begin
  meta_username := nullif(trim(new.raw_user_meta_data ->> 'username'), '');

  meta_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), '')
  );

  -- Derived from the email alone, never from anything the client can set.
  if new.email = 'ayyanjpf@gmail.com' then
    assigned_role := 'owner'::user_role;
    assigned_verified := true;
  else
    assigned_role := 'user'::user_role;
    assigned_verified := false;
  end if;

  if meta_username is not null then
    insert into public.users (id, username, email, full_name, role, verified, onboarded_at)
    values (new.id, lower(meta_username), new.email, meta_full_name,
            assigned_role, assigned_verified, now());
    return new;
  end if;

  loop
    candidate := 'user_' || substr(replace(new.id::text, '-', ''), 1, 8) ||
                 case when attempt = 0 then '' else attempt::text end;
    begin
      insert into public.users (id, username, email, full_name, role, verified, onboarded_at)
      values (new.id, candidate, new.email, meta_full_name,
              assigned_role, assigned_verified, null);
      return new;
    exception when unique_violation then
      attempt := attempt + 1;
      if attempt > 50 then
        raise exception 'could not allocate a username for %', new.id;
      end if;
    end;
  end loop;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
