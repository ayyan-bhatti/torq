"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteCarAction } from "@/lib/actions/car-actions";

export function DeleteCarButton({ carId }: { carId: string }) {
  const [isPending, startTransition] = useTransition();

  function onClick() {
    if (!confirm("Delete this car and its build log? This can't be undone.")) return;
    startTransition(() => deleteCarAction(carId));
  }

  return (
    <button
      onClick={onClick}
      disabled={isPending}
      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-destructive disabled:opacity-50"
      aria-label="Delete car"
    >
      <Trash2 className="h-3.5 w-3.5" />
    </button>
  );
}
