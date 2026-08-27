"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteBuildLogEntryAction } from "@/lib/actions/car-actions";

export function DeleteBuildLogButton({ entryId }: { entryId: string }) {
  const [isPending, startTransition] = useTransition();

  function onClick() {
    if (!confirm("Delete this build log entry?")) return;
    startTransition(() => deleteBuildLogEntryAction(entryId));
  }

  return (
    <button
      onClick={onClick}
      disabled={isPending}
      className="cursor-pointer text-muted hover:text-destructive disabled:opacity-50"
      aria-label="Delete entry"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
