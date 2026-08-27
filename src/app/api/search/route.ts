import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { search } from "@/lib/queries/search";

/**
 * Type-ahead search. A route handler rather than a Server Action because the
 * client fires this on nearly every keystroke and needs to abort in-flight
 * requests — plain fetch + AbortController is the right tool.
 *
 * Sign-in is required: an open endpoint here would let anyone enumerate the
 * whole user table a prefix at a time.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Generous enough not to interfere with real typing, tight enough to stop
  // someone scripting the endpoint to dump the user table.
  const { success } = await rateLimit({
    key: `search:${user.id}`,
    limit: 60,
    windowSeconds: 60,
  });
  if (!success) {
    return NextResponse.json({ error: "Slow down." }, { status: 429 });
  }

  const q = new URL(request.url).searchParams.get("q") ?? "";
  const results = await search(q);

  return NextResponse.json(results);
}
