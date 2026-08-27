-- =============================================================================
-- Auth: auto-create a public.users profile row whenever a Supabase Auth user
-- signs up. Runs as SECURITY DEFINER (owned by `postgres`, which has
-- BYPASSRLS) so it can insert regardless of the RLS policies defined below.
-- =============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, username, email)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'username',
      'user_' || substr(new.id::text, 1, 8)
    ),
    new.email
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- Row Level Security
--
-- NOTE: the app server (Next.js) talks to Postgres through Prisma using a
-- direct, privileged connection, so these policies are not consulted for
-- app-server traffic (authorization for that path is enforced per Server
-- Action: requireUser() + explicit ownership checks). RLS here is what
-- actually protects the data from Supabase's auto-generated REST/GraphQL API
-- and Realtime, both of which are reachable from a browser with nothing more
-- than the public anon key. Every table gets RLS enabled with default-deny;
-- explicit policies below are the only exceptions.
-- =============================================================================

alter table public.users enable row level security;
alter table public.cars enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.follows enable row level security;
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.build_log_entries enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.events enable row level security;
alter table public.event_attendees enable row level security;
alter table public.marketplace_listings enable row level security;
alter table public.notifications enable row level security;
alter table public.rate_limit_hits enable row level security;

-- users: public read (profiles), self-only update. Inserts happen only via
-- the trigger above; deletes are not exposed by the app.
create policy "users_select_all" on public.users for select using (true);
create policy "users_update_own" on public.users for update
  to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- cars: public garage views, owner-only writes.
create policy "cars_select_all" on public.cars for select using (true);
create policy "cars_insert_own" on public.cars for insert
  to authenticated with check (auth.uid() = user_id);
create policy "cars_update_own" on public.cars for update
  to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "cars_delete_own" on public.cars for delete
  to authenticated using (auth.uid() = user_id);

-- posts: public feed, owner-only writes.
create policy "posts_select_all" on public.posts for select using (true);
create policy "posts_insert_own" on public.posts for insert
  to authenticated with check (auth.uid() = user_id);
create policy "posts_delete_own" on public.posts for delete
  to authenticated using (auth.uid() = user_id);

-- comments: public read, owner-only writes.
create policy "comments_select_all" on public.comments for select using (true);
create policy "comments_insert_own" on public.comments for insert
  to authenticated with check (auth.uid() = user_id);
create policy "comments_delete_own" on public.comments for delete
  to authenticated using (auth.uid() = user_id);

-- likes: public read (counts), owner-only writes.
create policy "likes_select_all" on public.likes for select using (true);
create policy "likes_insert_own" on public.likes for insert
  to authenticated with check (auth.uid() = user_id);
create policy "likes_delete_own" on public.likes for delete
  to authenticated using (auth.uid() = user_id);

-- follows: public read (follower/following lists), self-only writes.
create policy "follows_select_all" on public.follows for select using (true);
create policy "follows_insert_own" on public.follows for insert
  to authenticated with check (auth.uid() = follower_id and follower_id <> following_id);
create policy "follows_delete_own" on public.follows for delete
  to authenticated using (auth.uid() = follower_id);

-- communities: public read; writes are admin/seed-managed only (no policy).
create policy "communities_select_all" on public.communities for select using (true);

-- community_members: public read (member counts / rosters), self-only join/leave.
create policy "community_members_select_all" on public.community_members for select using (true);
create policy "community_members_insert_own" on public.community_members for insert
  to authenticated with check (auth.uid() = user_id);
create policy "community_members_delete_own" on public.community_members for delete
  to authenticated using (auth.uid() = user_id);

-- build_log_entries: public read, writes restricted to the car's owner.
create policy "build_log_entries_select_all" on public.build_log_entries for select using (true);
create policy "build_log_entries_insert_own" on public.build_log_entries for insert
  to authenticated with check (
    auth.uid() = user_id
    and exists (select 1 from public.cars where cars.id = car_id and cars.user_id = auth.uid())
  );
create policy "build_log_entries_delete_own" on public.build_log_entries for delete
  to authenticated using (auth.uid() = user_id);

-- conversations: only participants can see a conversation; any authenticated
-- user may create one (participants are attached separately).
create policy "conversations_select_participant" on public.conversations for select
  to authenticated using (
    exists (
      select 1 from public.conversation_participants cp
      where cp.conversation_id = conversations.id and cp.user_id = auth.uid()
    )
  );
create policy "conversations_insert_authenticated" on public.conversations for insert
  to authenticated with check (true);

-- conversation_participants: visible to other participants of the same
-- conversation; a user may only add themselves as a participant.
create policy "conversation_participants_select_participant" on public.conversation_participants for select
  to authenticated using (
    exists (
      select 1 from public.conversation_participants cp2
      where cp2.conversation_id = conversation_participants.conversation_id and cp2.user_id = auth.uid()
    )
  );
create policy "conversation_participants_insert_own" on public.conversation_participants for insert
  to authenticated with check (auth.uid() = user_id);

-- messages: only conversation participants can read or send.
create policy "messages_select_participant" on public.messages for select
  to authenticated using (
    exists (
      select 1 from public.conversation_participants cp
      where cp.conversation_id = messages.conversation_id and cp.user_id = auth.uid()
    )
  );
create policy "messages_insert_participant" on public.messages for insert
  to authenticated with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversation_participants cp
      where cp.conversation_id = messages.conversation_id and cp.user_id = auth.uid()
    )
  );

-- events: public read, host-only create.
create policy "events_select_all" on public.events for select using (true);
create policy "events_insert_own" on public.events for insert
  to authenticated with check (auth.uid() = host_id);

-- event_attendees: public read (who's going), self-only RSVP/un-RSVP.
create policy "event_attendees_select_all" on public.event_attendees for select using (true);
create policy "event_attendees_insert_own" on public.event_attendees for insert
  to authenticated with check (auth.uid() = user_id);
create policy "event_attendees_delete_own" on public.event_attendees for delete
  to authenticated using (auth.uid() = user_id);

-- marketplace_listings: public read, owner-only create/update (e.g. mark as sold).
create policy "marketplace_listings_select_all" on public.marketplace_listings for select using (true);
create policy "marketplace_listings_insert_own" on public.marketplace_listings for insert
  to authenticated with check (auth.uid() = user_id);
create policy "marketplace_listings_update_own" on public.marketplace_listings for update
  to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- notifications: strictly private to the recipient. No insert policy: rows
-- are only ever created by the trusted app server.
create policy "notifications_select_own" on public.notifications for select
  to authenticated using (auth.uid() = user_id);
create policy "notifications_update_own" on public.notifications for update
  to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- rate_limit_hits: internal bookkeeping only, no client-facing policies
-- (RLS enabled above with zero policies = default deny for anon/authenticated).

-- =============================================================================
-- Realtime: expose inserts on notifications/messages to subscribed clients.
-- Delivery still respects the RLS SELECT policies above.
-- =============================================================================
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.messages;

-- =============================================================================
-- Storage: a single public "media" bucket, organized as
-- <feature>/<user_id>/<uuid>.<ext> (e.g. posts/<uuid>/<uuid>.webp). Reads are
-- public; writes/deletes are restricted to the owning user's folder.
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "media_public_read" on storage.objects for select
  using (bucket_id = 'media');

create policy "media_authenticated_insert" on storage.objects for insert
  to authenticated with check (
    bucket_id = 'media' and (storage.foldername(name))[2] = auth.uid()::text
  );

create policy "media_authenticated_delete" on storage.objects for delete
  to authenticated using (
    bucket_id = 'media' and (storage.foldername(name))[2] = auth.uid()::text
  );

-- =============================================================================
-- Seed data: fixed set of communities (no user-facing "create community" flow).
-- =============================================================================
insert into public.communities (id, name, description, tag, cover_image_url) values
  (gen_random_uuid(), 'JDM Legends', 'Skylines, Supras, RX-7s, and everything else that came out of Japan.', 'JDM', null),
  (gen_random_uuid(), 'American Muscle', 'Mustangs, Camaros, Chargers — big engines, bigger attitude.', 'Muscle', null),
  (gen_random_uuid(), 'EV Revolution', 'Teslas, Lightnings, Ioniqs, and the future of the build scene.', 'EV', null),
  (gen_random_uuid(), 'Off-Road & Overland', 'Jeeps, Broncos, and trucks built to leave the pavement behind.', 'Off-Road', null),
  (gen_random_uuid(), 'Euro Tuners', 'BMW, Audi, VW, Mercedes — precision German engineering, modified.', 'Euro', null),
  (gen_random_uuid(), 'Track Day Crew', 'If it has a roll cage and lap times, it belongs here.', 'Track', null)
on conflict (name) do nothing;
