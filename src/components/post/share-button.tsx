"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Share2 } from "lucide-react";
import { ShareSheet } from "@/components/post/share-sheet";
import { cn } from "@/lib/utils";

export function ShareButton({
  postId,
  isAuthenticated,
  canRepost,
  hasReposted = false,
  shareCount,
  className,
}: {
  postId: string;
  isAuthenticated: boolean;
  /** False for your own posts. */
  canRepost: boolean;
  hasReposted?: boolean;
  shareCount?: number;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [reposted, setReposted] = useState(hasReposted);
  const router = useRouter();

  // Resolved on the client so the link is correct on any host (localhost,
  // preview deployment, production) without threading an env var through.
  const postUrl =
    typeof window === "undefined" ? `/post/${postId}` : `${window.location.origin}/post/${postId}`;

  function onOpen() {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        aria-label="Share this post"
        className={cn(
          "flex cursor-pointer items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground",
          reposted && "text-accent",
          className
        )}
      >
        <Share2 className="h-5 w-5 transition-transform active:scale-90" strokeWidth={1.75} />
        {typeof shareCount === "number" && shareCount > 0 && (
          <span className="numeric text-xs">{shareCount}</span>
        )}
      </button>

      {/* Mounted only while open so the sheet's internal state resets each time. */}
      {open && (
        <ShareSheet
          open
          onClose={() => {
            setOpen(false);
            // Pick up the new repost / message so counts and threads are fresh.
            router.refresh();
          }}
          postId={postId}
          postUrl={postUrl}
          canRepost={canRepost}
          hasReposted={reposted}
          onRepostChange={setReposted}
        />
      )}
    </>
  );
}
