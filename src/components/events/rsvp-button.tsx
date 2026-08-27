"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { rsvpEventAction, cancelRsvpAction } from "@/lib/actions/event-actions";

export function RsvpButton({
  eventId,
  initialGoing,
  isAuthenticated,
}: {
  eventId: string;
  initialGoing: boolean;
  isAuthenticated: boolean;
}) {
  const [going, setGoing] = useState(initialGoing);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function onClick() {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    const next = !going;
    setGoing(next);
    startTransition(async () => {
      try {
        if (next) await rsvpEventAction(eventId);
        else await cancelRsvpAction(eventId);
        router.refresh();
      } catch {
        setGoing(!next);
      }
    });
  }

  return (
    <Button onClick={onClick} disabled={isPending} variant={going ? "secondary" : "primary"} size="lg">
      {going ? "You're going" : "RSVP"}
    </Button>
  );
}
