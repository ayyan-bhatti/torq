-- =============================================================================
-- Roles, post sharing (into DMs), and reposts.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. User roles + suspension
-- -----------------------------------------------------------------------------
create type "user_role" as enum ('user', 'admin', 'owner');

alter table "public"."users"
  add column "role" "user_role" not null default 'user',
  add column "suspended_at" timestamp(3);

-- -----------------------------------------------------------------------------
-- 2. Reposts: a post may boost another post.
-- -----------------------------------------------------------------------------
alter table "public"."posts"
  add column "repost_of_id" uuid;

alter table "public"."posts"
  add constraint "posts_repost_of_id_fkey"
  foreign key ("repost_of_id") references "public"."posts"("id")
  on delete cascade on update cascade;

create index "posts_repost_of_id_idx" on "public"."posts"("repost_of_id");

-- A post cannot repost itself. (Deeper cycles are prevented in application
-- code, which always re-points a repost-of-a-repost at the original.)
alter table "public"."posts"
  add constraint "posts_repost_of_id_not_self" check ("repost_of_id" is null or "repost_of_id" <> "id");

-- -----------------------------------------------------------------------------
-- 3. Sharing a post into a DM thread.
-- -----------------------------------------------------------------------------
alter table "public"."messages"
  add column "shared_post_id" uuid;

alter table "public"."messages"
  add constraint "messages_shared_post_id_fkey"
  foreign key ("shared_post_id") references "public"."posts"("id")
  on delete set null on update cascade;

-- =============================================================================
-- 4. SECURITY: lock down which columns of public.users a client may write.
--
-- The prior grant migration handed `authenticated` a table-wide UPDATE on
-- every table in `public`, and the `users_update_own` RLS policy only checks
-- *which row* is being written, not which columns. That combination was
-- harmless while every column was user-owned profile data, but `role` and
-- `suspended_at` are not: any signed-in user could have escalated themselves
-- to 'owner' (or un-suspended themselves) with a single PostgREST request
-- using nothing but the public anon key.
--
-- RLS cannot express "this column may not change", so use column-level
-- privileges instead: revoke the blanket UPDATE and grant it back only on
-- the profile fields the settings page actually edits. `role` and
-- `suspended_at` become writable exclusively by the trusted app server
-- (which connects as the table owner) and by service_role.
-- =============================================================================
revoke update on "public"."users" from anon, authenticated;

grant update ("username", "bio", "avatar_url", "location")
  on "public"."users" to authenticated;

-- =============================================================================
-- 5. Owner bootstrap.
--
-- Applied in two places so it holds no matter the ordering: the backfill
-- below covers the account if it already exists, and the trigger covers it
-- if the account signs up later.
-- =============================================================================
update "public"."users" set "role" = 'owner' where "email" = 'ayyanjpf@gmail.com';

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, username, email, role)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'username',
      'user_' || substr(new.id::text, 1, 8)
    ),
    new.email,
    case when new.email = 'ayyanjpf@gmail.com' then 'owner'::user_role else 'user'::user_role end
  );
  return new;
end;
$$;
