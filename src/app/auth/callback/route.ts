import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Where an OAuth provider sends the browser back to. Supabase hands over a
 * one-time `code`, which is exchanged here for a session cookie.
 *
 * New Google accounts land with a placeholder username, so requireUser()
 * forwards them to /welcome to pick a real one — this handler only needs to
 * establish the session and get out of the way.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next");

  // Only ever redirect within this app — never to an attacker-supplied origin.
  const next = nextParam?.startsWith("/") ? nextParam : "/feed";

  if (!code) {
    const reason = url.searchParams.get("error_description") ?? "Sign-in was cancelled.";
    return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(reason)}`, url.origin));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent("Could not complete sign-in. Try again.")}`, url.origin)
    );
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
