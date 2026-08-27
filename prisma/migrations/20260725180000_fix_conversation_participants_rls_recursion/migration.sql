-- The original conversation_participants SELECT policy queried
-- conversation_participants from within its own USING clause to check
-- membership. RLS applies recursively to that inner query too, so Postgres
-- correctly detects and rejects it: "infinite recursion detected in policy
-- for relation conversation_participants". This silently broke every
-- query that needs to check conversation membership under RLS (Realtime's
-- postgres_changes authorization check in particular — it fails closed,
-- so subscriptions "succeeded" but no change was ever delivered).
--
-- Fix: move the membership check into a SECURITY DEFINER function, whose
-- body runs with the function owner's privileges and therefore does not
-- re-trigger RLS on its internal query.
create or replace function public.is_conversation_participant(p_conversation_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_participants
    where conversation_id = p_conversation_id and user_id = auth.uid()
  );
$$;

drop policy if exists "conversation_participants_select_participant" on public.conversation_participants;
create policy "conversation_participants_select_participant" on public.conversation_participants for select
  to authenticated using (public.is_conversation_participant(conversation_id));

-- conversations/messages policies referenced conversation_participants
-- directly; route them through the same helper for consistency and to
-- avoid the equivalent recursion risk if conversation_participants' policy
-- changes again in the future.
drop policy if exists "conversations_select_participant" on public.conversations;
create policy "conversations_select_participant" on public.conversations for select
  to authenticated using (public.is_conversation_participant(id));

drop policy if exists "messages_select_participant" on public.messages;
create policy "messages_select_participant" on public.messages for select
  to authenticated using (public.is_conversation_participant(conversation_id));

drop policy if exists "messages_insert_participant" on public.messages;
create policy "messages_insert_participant" on public.messages for insert
  to authenticated with check (auth.uid() = sender_id and public.is_conversation_participant(conversation_id));
