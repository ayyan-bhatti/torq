import Link from "next/link";
import Image from "next/image";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { AdminDeletePostButton, AdminDeleteCommentButton } from "@/components/admin/moderation-buttons";
import { formatRelativeTime } from "@/lib/utils";

/** Start of the trailing 7-day window the "this week" deltas are measured against. */
function weekAgo(): Date {
  return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
}

export default async function AdminOverviewPage() {
  await requireModerator();

  const since = weekAgo();

  const [
    userCount,
    postCount,
    commentCount,
    carCount,
    newUsersThisWeek,
    newPostsThisWeek,
    suspendedCount,
    recentPosts,
    recentComments,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.post.count(),
    prisma.comment.count(),
    prisma.car.count(),
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.post.count({ where: { createdAt: { gte: since } } }),
    prisma.user.count({ where: { suspendedAt: { not: null } } }),
    prisma.post.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        caption: true,
        imageUrls: true,
        createdAt: true,
        repostOfId: true,
        user: { select: { username: true, avatarUrl: true } },
      },
    }),
    prisma.comment.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        body: true,
        createdAt: true,
        postId: true,
        user: { select: { username: true, avatarUrl: true } },
      },
    }),
  ]);

  return (
    <div className="flex flex-col gap-12">
      <section>
        <h2 className="label mb-4">This week</h2>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-4">
          <StatTile label="Members" value={userCount} delta={`+${newUsersThisWeek}`} />
          <StatTile label="Posts" value={postCount} delta={`+${newPostsThisWeek}`} />
          <StatTile label="Comments" value={commentCount} />
          <StatTile label="Cars" value={carCount} />
        </dl>

        {suspendedCount > 0 && (
          <p className="mt-4 text-sm text-muted">
            {suspendedCount} suspended {suspendedCount === 1 ? "account" : "accounts"} ·{" "}
            <Link href="/admin/users" className="text-accent hover:underline">
              review
            </Link>
          </p>
        )}
      </section>

      <section>
        <h2 className="label mb-4">Latest posts</h2>
        {recentPosts.length === 0 ? (
          <p className="text-sm text-dim">Nothing posted yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {recentPosts.map((post) => (
              <li key={post.id} className="flex items-center gap-4 py-3">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface">
                  {post.imageUrls[0] && (
                    <Image src={post.imageUrls[0]} alt="" fill sizes="48px" className="object-cover" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <Link
                    href={`/post/${post.id}`}
                    className="block truncate text-sm font-medium transition-colors hover:text-accent"
                  >
                    {post.caption || (post.repostOfId ? "Repost" : "Untitled post")}
                  </Link>
                  <p className="numeric text-xs text-dim">
                    @{post.user.username} · {formatRelativeTime(post.createdAt)}
                  </p>
                </div>

                <AdminDeletePostButton postId={post.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="label mb-4">Latest comments</h2>
        {recentComments.length === 0 ? (
          <p className="text-sm text-dim">No comments yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {recentComments.map((comment) => (
              <li key={comment.id} className="flex items-center gap-4 py-3">
                <Avatar
                  src={comment.user.avatarUrl}
                  username={comment.user.username}
                  size="sm"
                />

                <div className="min-w-0 flex-1">
                  <Link
                    href={`/post/${comment.postId}`}
                    className="block truncate text-sm transition-colors hover:text-accent"
                  >
                    {comment.body}
                  </Link>
                  <p className="numeric text-xs text-dim">
                    @{comment.user.username} · {formatRelativeTime(comment.createdAt)}
                  </p>
                </div>

                <AdminDeleteCommentButton commentId={comment.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatTile({ label, value, delta }: { label: string; value: number; delta?: string }) {
  return (
    <div className="flex flex-col bg-background px-5 py-4">
      <dt className="label">{label}</dt>
      <dd className="numeric mt-1.5 flex items-baseline gap-2 text-2xl font-semibold text-foreground">
        {value.toLocaleString()}
        {delta && <span className="text-xs font-medium text-accent">{delta}</span>}
      </dd>
    </div>
  );
}
