"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Realtime's `postgres_changes` filter re-checks RLS per event using
 * whatever JWT was attached when the channel joined. Subscribing
 * immediately on mount can race ahead of the client's internal session
 * sync, joining with no user token — the subscription "succeeds" but no
 * rows ever pass RLS, so nothing is ever delivered. Explicitly syncing the
 * access token before subscribing avoids that race.
 */
export async function syncRealtimeAuth(supabase: SupabaseClient) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (session) {
    await supabase.realtime.setAuth(session.access_token);
  }
}
