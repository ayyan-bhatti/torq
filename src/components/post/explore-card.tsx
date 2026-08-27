import Link from "next/link";
import Image from "next/image";
import { Heart, MessageCircle } from "lucide-react";

export interface ExploreCardPost {
  id: string;
  imageUrls: string[];
  caption: string | null;
  user: { username: string };
  car: { make: string; model: string; year: number } | null;
  repostOf: { id: string; imageUrls: string[] } | null;
  _count: { likes: number; comments: number };
}

export function ExploreCard({ post, index }: { post: ExploreCardPost; index?: number }) {
  // Reposts carry no imagery of their own; fall back to the original's.
  const cover = post.imageUrls[0] ?? post.repostOf?.imageUrls[0];
  if (!cover) return null;

  const href = `/post/${post.repostOf?.id ?? post.id}`;
  const headline = post.car ? `${post.car.year} ${post.car.make} ${post.car.model}` : null;

  return (
    <Link
      href={href}
      className="frame group relative mb-4 block break-inside-avoid overflow-hidden rounded-2xl border border-border bg-surface"
    >
      <Image
        src={cover}
        alt={headline ?? "Build photo"}
        width={500}
        height={650}
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        className="w-full object-cover"
      />

      {/* Editorial overlay: index + car name slide up, stats fade in. */}
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/85 via-black/20 to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
        {typeof index === "number" && (
          <span className="numeric mb-1 text-[10px] uppercase tracking-[0.18em] text-white/60">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}

        {headline && (
          <p className="translate-y-1 font-display text-sm font-semibold leading-tight text-white transition-transform duration-300 group-hover:translate-y-0">
            {headline}
          </p>
        )}

        <div className="mt-2 flex items-center gap-4 text-white/80">
          <span className="flex items-center gap-1.5 text-xs">
            <Heart className="h-3.5 w-3.5 fill-white/80" /> {post._count.likes}
          </span>
          <span className="flex items-center gap-1.5 text-xs">
            <MessageCircle className="h-3.5 w-3.5" /> {post._count.comments}
          </span>
          <span className="ml-auto truncate text-xs">@{post.user.username}</span>
        </div>
      </div>
    </Link>
  );
}
