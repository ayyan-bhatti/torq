"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { PostCard } from "@/components/post/post-card";
import { loadFeedPage } from "@/lib/actions/feed-actions";
import type { FeedPage, FeedPost } from "@/lib/queries/feed-queries";

/**
 * The feed body: server-rendered first page, then infinite scroll.
 *
 * The sentinel sits a screen below the last card so the next page is usually
 * already in place by the time it would have been needed — the list grows
 * without the viewport ever stopping at a spinner.
 */
export function FeedList({
  initialPosts,
  initialCursor,
  currentUserId,
  canModerate,
}: {
  initialPosts: FeedPost[];
  initialCursor: string | null;
  currentUserId: string;
  canModerate: boolean;
}) {
  const [posts, setPosts] = useState(initialPosts);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const sentinelRef = useRef<HTMLDivElement>(null);
  // Guards against the observer firing again while a request is in flight.
  const busyRef = useRef(false);

  const loadMore = useCallback(async () => {
    if (busyRef.current || !cursor) return;
    busyRef.current = true;
    setLoading(true);
    setFailed(false);

    try {
      const page: FeedPage = await loadFeedPage(cursor);
      setPosts((prev) => {
        // Belt and braces: a post could arrive twice if someone posts mid-scroll.
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...page.posts.filter((p) => !seen.has(p.id))];
      });
      setCursor(page.nextCursor);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
      busyRef.current = false;
    }
  }, [cursor]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !cursor) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadMore();
      },
      { rootMargin: "800px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [cursor, loadMore]);

  return (
    <>
      <div className="flex flex-col gap-10">
        {posts.map((post, i) => (
          <PostCard
            key={post.id}
            post={post}
            currentUserId={currentUserId}
            isAuthenticated
            canModerate={canModerate}
            index={i}
            priority={i === 0}
          />
        ))}
      </div>

      {cursor && (
        <div ref={sentinelRef} className="flex justify-center py-10">
          {failed ? (
            <button
              type="button"
              onClick={() => void loadMore()}
              className="cursor-pointer rounded-full border border-border px-5 py-2.5 text-sm font-medium text-muted transition-colors hover:border-border-strong hover:text-foreground"
            >
              Couldn&apos;t load more — retry
            </button>
          ) : (
            <Loader2
              className={`h-5 w-5 animate-spin text-dim ${loading ? "opacity-100" : "opacity-0"}`}
            />
          )}
        </div>
      )}

      {!cursor && posts.length > 0 && (
        <p className="py-12 text-center text-sm text-dim">You&apos;re all caught up.</p>
      )}
    </>
  );
}
