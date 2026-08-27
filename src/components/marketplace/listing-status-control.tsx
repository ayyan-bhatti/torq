"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { markListingSoldAction, relistListingAction } from "@/lib/actions/marketplace-actions";

export function ListingStatusControl({ listingId, status }: { listingId: string; status: "available" | "sold" }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function toggle() {
    startTransition(async () => {
      if (status === "available") await markListingSoldAction(listingId);
      else await relistListingAction(listingId);
      router.refresh();
    });
  }

  return (
    <Button onClick={toggle} disabled={isPending} variant={status === "available" ? "secondary" : "primary"}>
      {status === "available" ? "Mark as sold" : "Relist as available"}
    </Button>
  );
}
