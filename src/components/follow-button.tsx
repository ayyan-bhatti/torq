"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { followUserAction, unfollowUserAction } from "@/lib/actions/follow-actions";

export function FollowButton({
  targetUserId,
  initialFollowing,
  isAuthenticated,
}: {
  targetUserId: string;
  initialFollowing: boolean;
  isAuthenticated: boolean;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function onClick() {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    const next = !following;
    setFollowing(next);
    startTransition(async () => {
      try {
        if (next) {
          await followUserAction(targetUserId);
        } else {
          await unfollowUserAction(targetUserId);
        }
        router.refresh();
      } catch {
        setFollowing(!next);
      }
    });
  }

  return (
    <Button
      onClick={onClick}
      disabled={isPending}
      variant={following ? "secondary" : "primary"}
      size="sm"
    >
      {following ? "Following" : "Follow"}
    </Button>
  );
}
