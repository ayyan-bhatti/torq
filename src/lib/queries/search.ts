import "server-only";
import { prisma } from "@/lib/prisma";

export interface UserResult {
  id: string;
  username: string;
  fullName: string | null;
  avatarUrl: string | null;
  verified: boolean;
  role: "user" | "admin" | "owner";
  followers: number;
}

export interface PostResult {
  id: string;
  caption: string | null;
  imageUrl: string | null;
  username: string;
  car: string | null;
}

export interface SearchResults {
  users: UserResult[];
  posts: PostResult[];
}

/** Below this, a query matches too much of the table to be useful. */
const MIN_QUERY_LENGTH = 2;
const USER_LIMIT = 8;
const POST_LIMIT = 6;

/**
 * Instagram-style lookup: people first, then content.
 *
 * People are ranked by follower count so that searching a common prefix
 * surfaces the accounts someone is most likely to mean, rather than whichever
 * row Postgres happens to return first.
 */
export async function search(rawQuery: string): Promise<SearchResults> {
  const q = rawQuery.trim();
  if (q.length < MIN_QUERY_LENGTH) return { users: [], posts: [] };

  // A leading @ or # is how people type these; treat it as a hint, not a literal.
  const term = q.replace(/^[@#]/, "");
  if (!term) return { users: [], posts: [] };

  const [users, posts] = await Promise.all([
    prisma.user.findMany({
      where: {
        OR: [
          { username: { contains: term, mode: "insensitive" } },
          { fullName: { contains: term, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        avatarUrl: true,
        verified: true,
        role: true,
        _count: { select: { followers: true } },
      },
      orderBy: [{ followers: { _count: "desc" } }, { username: "asc" }],
      take: USER_LIMIT,
    }),

    prisma.post.findMany({
      where: {
        OR: [
          { caption: { contains: term, mode: "insensitive" } },
          { car: { make: { contains: term, mode: "insensitive" } } },
          { car: { model: { contains: term, mode: "insensitive" } } },
        ],
      },
      select: {
        id: true,
        caption: true,
        imageUrls: true,
        user: { select: { username: true } },
        car: { select: { make: true, model: true, year: true } },
      },
      orderBy: { createdAt: "desc" },
      take: POST_LIMIT,
    }),
  ]);

  return {
    users: users.map((u) => ({
      id: u.id,
      username: u.username,
      fullName: u.fullName,
      avatarUrl: u.avatarUrl,
      verified: u.verified,
      role: u.role,
      followers: u._count.followers,
    })),
    posts: posts.map((p) => ({
      id: p.id,
      caption: p.caption,
      imageUrl: p.imageUrls[0] ?? null,
      username: p.user.username,
      car: p.car ? `${p.car.year} ${p.car.make} ${p.car.model}` : null,
    })),
  };
}
