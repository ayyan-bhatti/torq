"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { toggleLikeAction } from "@/lib/actions/post-actions";

export function LikeButton({
  postId,
  initialLiked,
  initialCount,
  isAuthenticated,
}: {
  postId: string;
  initialLiked: boolean;
  initialCount: number;
  isAuthenticated: boolean;
}) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function onClick() {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    const next = !liked;
    setLiked(next);
    setCount((c) => c + (next ? 1 : -1));
    startTransition(async () => {
      try {
        await toggleLikeAction(postId);
      } catch {
        setLiked(!next);
        setCount((c) => c + (next ? -1 : 1));
      }
    });
  }

  return (
    <button
      onClick={onClick}
      disabled={isPending}
      className="flex cursor-pointer items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
      aria-pressed={liked}
      aria-label={liked ? "Unlike" : "Like"}
    >
      <Heart
        className={cn("h-5 w-5 transition-transform active:scale-90", liked && "scale-105 fill-accent text-accent")}
        strokeWidth={1.75}
      />
      <span className={cn(liked && "text-accent")}>{count}</span>
    </button>
  );
}
