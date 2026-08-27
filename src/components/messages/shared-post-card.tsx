import Link from "next/link";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SharedPostPreview {
  id: string;
  caption: string | null;
  imageUrls: string[];
  user: { username: string };
  car: { make: string; model: string; year: number } | null;
}

/**
 * A post shared into a DM thread. Deliberately compact and image-led so a
 * run of shares still reads as a conversation rather than a feed.
 */
export function SharedPostCard({
  post,
  mine = false,
}: {
  post: SharedPostPreview;
  mine?: boolean;
}) {
  const cover = post.imageUrls[0];
  const headline = post.car ? `${post.car.year} ${post.car.make} ${post.car.model}` : post.caption;

  return (
    <Link
      href={`/post/${post.id}`}
      className={cn(
        "frame block w-56 overflow-hidden rounded-2xl border transition-colors",
        mine ? "border-accent/40 bg-black/20" : "border-border bg-surface-elevated hover:border-border-strong"
      )}
    >
      <div className="relative aspect-square bg-surface">
        {cover ? (
          <Image src={cover} alt={headline ?? "Shared post"} fill sizes="224px" className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-dim">
            <ImageOff className="h-6 w-6" />
          </div>
        )}
      </div>

      <div className="p-3">
        <p className="label mb-1">@{post.user.username}</p>
        {headline && (
          <p className="line-clamp-2 font-display text-sm font-semibold leading-tight text-foreground">
            {headline}
          </p>
        )}
      </div>
    </Link>
  );
}

/** The message-list preview text for a share. */
export function sharedPostPreviewText(post: SharedPostPreview | null): string {
  if (!post) return "Shared a post";
  if (post.car) return `Shared a ${post.car.year} ${post.car.make} ${post.car.model}`;
  return `Shared @${post.user.username}'s post`;
}
