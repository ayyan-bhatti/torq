"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { startConversationAction } from "@/lib/actions/message-actions";

export function StartConversationButton({
  targetUserId,
  isAuthenticated,
}: {
  targetUserId: string;
  isAuthenticated: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function onClick() {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    startTransition(() => startConversationAction(targetUserId));
  }

  return (
    <Button onClick={onClick} disabled={isPending} variant="secondary">
      <MessageCircle className="h-4 w-4" /> Message
    </Button>
  );
}
