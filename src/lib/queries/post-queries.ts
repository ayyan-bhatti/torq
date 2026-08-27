import "server-only";
import { prisma } from "@/lib/prisma";

const postAuthorSelect = { id: true, username: true, avatarUrl: true, verified: true } as const;
const postCarSelect = { id: true, make: true, model: true, year: true } as const;

export const postCardSelect = {
  id: true,
  caption: true,
  imageUrls: true,
  createdAt: true,
  user: { select: postAuthorSelect },
  car: { select: postCarSelect },
  // When set, this post is a boost of another one; the original supplies the
  // imagery and the car, the wrapper supplies the quote.
  repostOf: {
    select: {
      id: true,
      caption: true,
      imageUrls: true,
      createdAt: true,
      user: { select: postAuthorSelect },
      car: { select: postCarSelect },
      // Engagement belongs to the original, not the boost wrapper — a
      // repost's own like/comment counts are always zero.
      _count: { select: { likes: true, comments: true, reposts: true } },
    },
  },
  _count: { select: { likes: true, comments: true, reposts: true } },
} as const;

/**
 * Annotates posts with the viewer's own like/repost state in two batched
 * queries, rather than a correlated subquery per row.
 */
export async function attachViewerState<
  T extends { id: string; repostOf?: { id: string } | null },
>(posts: T[], viewerId?: string): Promise<(T & { likedByViewer: boolean; repostedByViewer: boolean })[]> {
  if (!viewerId || posts.length === 0) {
    return posts.map((p) => ({ ...p, likedByViewer: false, repostedByViewer: false }));
  }

  const postIds = posts.map((p) => p.id);
  // A repost's like/repost state belongs to the original, not the wrapper.
  const originalIds = posts.map((p) => p.repostOf?.id ?? p.id);

  const [likedRows, repostRows] = await Promise.all([
    prisma.like.findMany({
      where: { userId: viewerId, postId: { in: [...new Set([...postIds, ...originalIds])] } },
      select: { postId: true },
    }),
    prisma.post.findMany({
      where: { userId: viewerId, repostOfId: { in: [...new Set(originalIds)] } },
      select: { repostOfId: true },
    }),
  ]);

  const likedSet = new Set(likedRows.map((r) => r.postId));
  const repostedSet = new Set(repostRows.map((r) => r.repostOfId));

  return posts.map((p) => {
    // Likes and reposts always attach to the original post, so a boost shows
    // the same state as the thing it boosts.
    const engagementId = p.repostOf?.id ?? p.id;
    return {
      ...p,
      likedByViewer: likedSet.has(engagementId),
      repostedByViewer: repostedSet.has(engagementId),
    };
  });
}
