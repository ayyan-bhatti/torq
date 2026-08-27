import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Repeat2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, canModerate } from "@/lib/auth";
import { Avatar } from "@/components/ui/avatar";
import { ImageCarousel } from "@/components/post/image-carousel";
import { LikeButton } from "@/components/post/like-button";
import { PostMenu } from "@/components/post/post-menu";
import { ShareButton } from "@/components/post/share-button";
import { CommentSection } from "@/components/post/comment-section";
import { formatRelativeTime } from "@/lib/utils";

/** Memoized so generateMetadata and the page body share one query. */
const getPost = cache(async (postId: string) =>
  prisma.post.findUnique({
    where: { id: postId },
    include: {
      user: { select: { id: true, username: true, avatarUrl: true, bio: true } },
      car: { select: { id: true, make: true, model: true, year: true, trim: true, mods: true } },
      repostOf: {
        select: {
          id: true,
          caption: true,
          imageUrls: true,
          user: { select: { username: true } },
        },
      },
      _count: { select: { likes: true, comments: true, reposts: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, username: true, avatarUrl: true } } },
      },
    },
  })
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ postId: string }>;
}): Promise<Metadata> {
  const { postId } = await params;
  const post = await getPost(postId);
  if (!post) return { title: "Post" };

  const car = post.car;
  const headline = car ? `${car.year} ${car.make} ${car.model}` : `@${post.user.username}`;
  const description = post.caption?.slice(0, 200) ?? `A build posted by @${post.user.username} on Torq.`;

  return {
    title: `${post.user.username}${post.caption ? `: ${post.caption.slice(0, 60)}` : ""}`,
    description,
    // The image itself comes from the sibling opengraph-image route.
    openGraph: {
      type: "article",
      title: headline,
      description,
      url: `/post/${post.id}`,
    },
    twitter: { card: "summary_large_image", title: headline, description },
  };
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  const { postId } = await params;
  const viewer = await getCurrentUser();
  const post = await getPost(postId);

  if (!post) notFound();

  // A repost has no imagery of its own — fall back to the original's.
  const images = post.imageUrls.length > 0 ? post.imageUrls : (post.repostOf?.imageUrls ?? []);

  const [likedByViewer, repostedByViewer] = viewer
    ? await Promise.all([
        prisma.like
          .findUnique({ where: { postId_userId: { postId: post.id, userId: viewer.id } }, select: { id: true } })
          .then(Boolean),
        prisma.post
          .findFirst({
            where: { userId: viewer.id, repostOfId: post.repostOf?.id ?? post.id },
            select: { id: true },
          })
          .then(Boolean),
      ])
    : [false, false];

  const car = post.car;
  const headline = car ? `${car.year} ${car.make} ${car.model}` : null;
  const mods = Array.isArray(car?.mods) ? (car.mods as unknown[]).filter((m): m is string => typeof m === "string") : [];
  const isAuthor = viewer?.id === post.user.id;

  return (
    <article className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-14">
      <header className="mb-8">
        <span className="label mb-3 block">
          {post.repostOf ? "Repost" : "Build"} · {formatRelativeTime(post.createdAt)}
        </span>

        <div className="flex items-start justify-between gap-6">
          <h1 className="max-w-3xl font-display text-headline font-semibold text-foreground">
            {headline ?? `@${post.user.username}`}
          </h1>
          <PostMenu postId={post.id} isAuthor={isAuthor} canModerate={canModerate(viewer) && !isAuthor} />
        </div>

        {post.repostOf && (
          <p className="mt-3 flex items-center gap-2 text-sm text-dim">
            <Repeat2 className="h-4 w-4" strokeWidth={2} />
            Originally posted by{" "}
            <Link href={`/post/${post.repostOf.id}`} className="text-foreground hover:text-accent">
              @{post.repostOf.user.username}
            </Link>
          </p>
        )}

        <div className="rule mt-6" />
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-14">
        {/* Imagery column — sticky on desktop so the comments scroll beside it. */}
        <div className="lg:sticky lg:top-8 lg:self-start">
          <div className="frame overflow-hidden rounded-3xl border border-border">
            <ImageCarousel images={images} alt={post.caption ?? "Post"} aspect="aspect-[4/5]" priority />
          </div>

          <div className="mt-5 flex items-center gap-6">
            <LikeButton
              postId={post.id}
              initialLiked={likedByViewer}
              initialCount={post._count.likes}
              isAuthenticated={Boolean(viewer)}
            />
            <span className="flex items-center gap-1.5 text-sm text-muted">
              <span className="numeric text-xs">{post._count.comments}</span>
              {post._count.comments === 1 ? "comment" : "comments"}
            </span>
            <ShareButton
              postId={post.id}
              isAuthenticated={Boolean(viewer)}
              canRepost={!isAuthor}
              hasReposted={repostedByViewer}
              shareCount={post._count.reposts}
            />
          </div>
        </div>

        {/* Editorial column */}
        <div className="flex min-w-0 flex-col">
          <Link
            href={`/u/${post.user.username}`}
            className="group flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
          >
            <Avatar src={post.user.avatarUrl} username={post.user.username} size="md" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">@{post.user.username}</p>
              {post.user.bio && <p className="truncate text-xs text-muted">{post.user.bio}</p>}
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-dim transition-colors group-hover:text-accent" />
          </Link>

          {post.caption && (
            <p className="mt-6 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-foreground">
              {post.caption}
            </p>
          )}

          {car && (
            <section className="mt-8">
              <h2 className="label mb-3">Specs</h2>
              <dl className="flex flex-col divide-y divide-border border-y border-border">
                <SpecRow label="Year" value={String(car.year)} />
                <SpecRow label="Make" value={car.make} />
                <SpecRow label="Model" value={car.model} />
                {car.trim && <SpecRow label="Trim" value={car.trim} />}
                {mods.length > 0 && <SpecRow label="Mods" value={`${mods.length}`} />}
              </dl>

              {mods.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {mods.slice(0, 12).map((mod) => (
                    <li
                      key={mod}
                      className="rounded-full border border-border px-3 py-1 text-xs text-muted"
                    >
                      {mod}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section className="mt-10">
            <h2 className="label mb-4">Comments · {post._count.comments}</h2>
            <CommentSection
              postId={post.id}
              initialComments={post.comments}
              currentUserId={viewer?.id}
              isAuthenticated={Boolean(viewer)}
              canModerate={canModerate(viewer)}
            />
          </section>
        </div>
      </div>
    </article>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between py-2.5">
      <dt className="label">{label}</dt>
      <dd className="numeric text-sm text-foreground">{value}</dd>
    </div>
  );
}
