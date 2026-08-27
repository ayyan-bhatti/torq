"use server";

import { requireUser } from "@/lib/auth";
import { fetchFeedPage, type FeedPage } from "@/lib/queries/feed-queries";

/**
 * Server Action wrapper the infinite-scroll list calls as it advances.
 *
 * Thin on purpose: a "use server" module may only export async functions, so
 * the page size, the types and the query itself live in feed-queries.
 */
export async function loadFeedPage(cursor?: string | null): Promise<FeedPage> {
  const user = await requireUser();
  return fetchFeedPage(user.id, cursor);
}
