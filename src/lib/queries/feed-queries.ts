import "server-only";
import { prisma } from "@/lib/prisma";
import { postCardSelect, attachViewerState } from "@/lib/queries/post-queries";
import type { PostCardData } from "@/components/post/post-card";

/** Posts fetched per request, on first render and on each scroll. */
export const FEED_PAGE_SIZE = 12;

export type FeedPost = PostCardData & { likedByViewer: boolean; repostedByViewer: boolean };

export interface FeedPage {
  posts: FeedPost[];
  nextCursor: string | null;
}

/**
 * One page of a viewer's following-feed.
 *
 * Ordered by (createdAt, id) and paged with a keyset cursor rather than
 * offset: with offset, a post created while someone is scrolling shifts every
 * later row and they see a duplicate. The id tiebreak keeps the ordering
 * total, so the cursor can never land ambiguously between two posts that
 * share a timestamp.
 *
 * Lives outside the "use server" module because that file may only export
 * async functions — the constant and types would break the build there.
 */
export async function fetchFeedPage(viewerId: string, cursor?: string | null): Promise<FeedPage> {
  const following = await prisma.follow.findMany({
    where: { followerId: viewerId },
    select: { followingId: true },
  });
  const authorIds = [viewerId, ...following.map((f) => f.followingId)];

  const rows = await prisma.post.findMany({
    where: { userId: { in: authorIds } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    // Over-fetch by one to learn whether another page exists without a count.
    take: FEED_PAGE_SIZE + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: postCardSelect,
  });

  const hasMore = rows.length > FEED_PAGE_SIZE;
  const page = hasMore ? rows.slice(0, FEED_PAGE_SIZE) : rows;
  const posts = await attachViewerState(page, viewerId);

  return { posts, nextCursor: hasMore ? page[page.length - 1].id : null };
}
