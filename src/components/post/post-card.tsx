import Link from "next/link";
import { MessageCircle, Repeat2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { ImageCarousel } from "@/components/post/image-carousel";
import { LikeButton } from "@/components/post/like-button";
import { PostMenu } from "@/components/post/post-menu";
import { ShareButton } from "@/components/post/share-button";
import { UserName } from "@/components/ui/verified-badge";
import { formatRelativeTime } from "@/lib/utils";

interface PostAuthor {
  id: string;
  username: string;
  avatarUrl: string | null;
  verified?: boolean;
}

interface PostCar {
  id: string;
  make: string;
  model: string;
  year: number;
}

export interface PostCardData {
  id: string;
  caption: string | null;
  imageUrls: string[];
  createdAt: Date | string;
  user: PostAuthor;
  car: PostCar | null;
  repostOf: {
    id: string;
    caption: string | null;
    imageUrls: string[];
    createdAt: Date | string;
    user: PostAuthor;
    car: PostCar | null;
    _count: { likes: number; comments: number; reposts: number };
  } | null;
  _count: { likes: number; comments: number; reposts: number };
  likedByViewer: boolean;
  repostedByViewer: boolean;
}

/**
 * One item in the editorial feed.
 *
 * The layout leads with the car as a headline rather than with the avatar —
 * the build is the subject, the poster is the byline. A repost renders the
 * original's imagery under a boost banner, so the feed never shows an empty
 * frame for a post that carries no photos of its own.
 */
export function PostCard({
  post,
  currentUserId,
  isAuthenticated,
  canModerate = false,
  index,
  priority = false,
}: {
  post: PostCardData;
  currentUserId?: string;
  isAuthenticated: boolean;
  canModerate?: boolean;
  /** Position in the feed, rendered as the editorial index marker. */
  index?: number;
  priority?: boolean;
}) {
  const source = post.repostOf ?? post;
  const isRepost = Boolean(post.repostOf);
  const isAuthor = post.user.id === currentUserId;
  // Engagement lives on the original; a repost wrapper's own counts are zero.
  const counts = source._count;

  const car = source.car;
  const headline = car ? `${car.year} ${car.make} ${car.model}` : null;
  // A repost's own caption is the quote; otherwise show the original caption.
  const quote = isRepost ? post.caption : null;
  const body = source.caption;

  return (
    <article className="group animate-fade-up border-b border-border pb-10 last:border-b-0">
      {isRepost && (
        <div className="mb-4 flex items-center gap-2 text-xs text-dim">
          <Repeat2 className="h-3.5 w-3.5" strokeWidth={2} />
          <Link href={`/u/${post.user.username}`} className="font-medium hover:text-foreground">
            <UserName username={post.user.username} verified={post.user.verified} />
          </Link>
          <span>reposted</span>
        </div>
      )}

      {quote && (
        <p className="mb-4 whitespace-pre-wrap break-words border-l-2 border-accent pl-4 text-[15px] leading-relaxed text-foreground">
          {quote}
        </p>
      )}

      <header className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          {typeof index === "number" && (
            <span className="label mb-2 block">
              {String(index + 1).padStart(2, "0")} {headline ? "/ Build" : "/ Post"}
            </span>
          )}

          {headline ? (
            <Link href={`/cars/${car!.id}`} className="block">
              <h2 className="font-display text-title font-semibold text-foreground transition-colors group-hover:text-accent">
                {headline}
              </h2>
            </Link>
          ) : (
            <h2 className="sr-only">Post by @{source.user.username}</h2>
          )}

          <div className="mt-2 flex items-center gap-2.5">
            <Link href={`/u/${source.user.username}`} className="shrink-0">
              <Avatar src={source.user.avatarUrl} username={source.user.username} size="sm" />
            </Link>
            <Link
              href={`/u/${source.user.username}`}
              className="text-sm font-medium text-foreground hover:text-accent"
            >
              <UserName username={source.user.username} verified={source.user.verified} />
            </Link>
            <span className="text-dim">·</span>
            <time className="numeric text-xs text-dim">{formatRelativeTime(source.createdAt)}</time>
          </div>
        </div>

        <PostMenu
          postId={post.id}
          isAuthor={isAuthor}
          canModerate={canModerate && !isAuthor}
        />
      </header>

      <Link href={`/post/${source.id}`} className="frame block overflow-hidden rounded-2xl">
        <ImageCarousel images={source.imageUrls} alt={body ?? "Post"} priority={priority} />
      </Link>

      <div className="mt-4 flex items-center gap-5">
        <LikeButton
          postId={source.id}
          initialLiked={post.likedByViewer}
          initialCount={counts.likes}
          isAuthenticated={isAuthenticated}
        />

        <Link
          href={`/post/${source.id}`}
          className="flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
        >
          <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
          <span className="numeric text-xs">{counts.comments}</span>
        </Link>

        <ShareButton
          postId={source.id}
          isAuthenticated={isAuthenticated}
          canRepost={source.user.id !== currentUserId}
          hasReposted={post.repostedByViewer}
          shareCount={counts.reposts}
        />
      </div>

      {body && !isRepost && (
        <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-muted">
          {body}
        </p>
      )}
    </article>
  );
}
