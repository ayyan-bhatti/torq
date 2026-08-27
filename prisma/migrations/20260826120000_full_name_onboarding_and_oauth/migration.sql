-- Full name, onboarding state, and an OAuth-aware new-user trigger.

alter table public.users add column if not exists full_name text;
alter table public.users add column if not exists onboarded_at timestamp(3);

-- Existing accounts all chose their own username at signup, so none of them
-- should be dragged through the /welcome username picker.
update public.users set onboarded_at = created_at where onboarded_at is null;

-- Usernames are compared case-insensitively: @Ayyan and @ayyan are the same
-- handle. The app lowercases on input; this index is what actually enforces
-- it, including for rows the trigger below inserts.
create unique index if not exists users_username_lower_key
  on public.users (lower(username));

-- -----------------------------------------------------------------------------
-- handle_new_user
--
-- Runs for every auth.users insert, covering two very different paths:
--
--   email/password — the app validated and reserved a username, passes it in
--     raw_user_meta_data, and the account is onboarded on arrival.
--
--   OAuth (Google) — no username exists. Rather than fail, mint a collision-free
--     placeholder and leave onboarded_at null so requireUser() routes them to
--     /welcome to choose a real one.
--
-- A unique violation here would surface as an opaque 500 from Supabase Auth, so
-- the placeholder path retries instead of trusting a single guess.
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
begin
  meta_username := nullif(trim(new.raw_user_meta_data ->> 'username'), '');

  -- Google returns the display name as full_name; other providers use name.
  meta_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), '')
  );

  if meta_username is not null then
    insert into public.users (id, username, email, full_name, onboarded_at)
    values (new.id, lower(meta_username), new.email, meta_full_name, now());
    return new;
  end if;

  -- No username supplied: derive a placeholder and retry on collision.
  loop
    candidate := 'user_' || substr(replace(new.id::text, '-', ''), 1, 8) ||
                 case when attempt = 0 then '' else attempt::text end;
    begin
      insert into public.users (id, username, email, full_name, onboarded_at)
      values (new.id, candidate, new.email, meta_full_name, null);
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
