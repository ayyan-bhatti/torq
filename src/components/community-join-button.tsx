"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { joinCommunityAction, leaveCommunityAction } from "@/lib/actions/community-actions";

export function CommunityJoinButton({
  communityId,
  initialJoined,
  isAuthenticated,
  size = "sm",
}: {
  communityId: string;
  initialJoined: boolean;
  isAuthenticated: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const [joined, setJoined] = useState(initialJoined);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function onClick() {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    const next = !joined;
    setJoined(next);
    startTransition(async () => {
      try {
        if (next) await joinCommunityAction(communityId);
        else await leaveCommunityAction(communityId);
        router.refresh();
      } catch {
        setJoined(!next);
      }
    });
  }

  return (
    <Button onClick={onClick} disabled={isPending} variant={joined ? "secondary" : "primary"} size={size}>
      {joined ? "Joined" : "Join"}
    </Button>
  );
}
