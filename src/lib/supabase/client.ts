"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { clientEnv } from "@/lib/env.client";

// A singleton browser client so every component shares one Realtime
// websocket connection (multiplexing channels over it) instead of each
// component mount opening its own — the latter is wasteful and, worse,
// leaves duplicate/abandoned connections in dev under StrictMode's
// double-invoked effects.
let browserClient: SupabaseClient | undefined;

export function createClient() {
  browserClient ??= createBrowserClient(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  return browserClient;
}
