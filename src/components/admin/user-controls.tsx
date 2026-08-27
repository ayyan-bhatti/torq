"use client";

import { useState, useTransition } from "react";
import type { UserRole } from "@prisma/client";
import { Loader2, BadgeCheck } from "lucide-react";
import {
  setUserRoleAction,
  setUserSuspendedAction,
  setUserVerifiedAction,
} from "@/lib/actions/admin-actions";
import { cn } from "@/lib/utils";

// Mirrors setUserRoleSchema: ownership is not grantable through the API, so
// it is not offered here either.
const ASSIGNABLE_ROLES = ["user", "admin"] as const;
type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export function UserRoleControl({ userId, role }: { userId: string; role: UserRole }) {
  const [current, setCurrent] = useState<AssignableRole>(
    role === "admin" ? "admin" : "user"
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onChange(next: AssignableRole) {
    if (next === current) return;
    const previous = current;
    setCurrent(next);
    setError(null);

    startTransition(async () => {
      try {
        await setUserRoleAction({ userId, role: next });
      } catch (err) {
        setCurrent(previous);
        setError(err instanceof Error ? err.message : "Couldn't change the role.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <select
        value={current}
        disabled={isPending}
        onChange={(e) => onChange(e.target.value as AssignableRole)}
        aria-label="Role"
        className="h-9 cursor-pointer rounded-full border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:border-accent focus-visible:outline-none disabled:opacity-50"
      >
        {ASSIGNABLE_ROLES.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>
      {error && <span className="max-w-48 text-right text-[10px] text-destructive">{error}</span>}
    </div>
  );
}

export function UserSuspendControl({
  userId,
  suspended,
  disabled = false,
}: {
  userId: string;
  suspended: boolean;
  disabled?: boolean;
}) {
  const [current, setCurrent] = useState(suspended);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onToggle() {
    const next = !current;
    if (next && !confirm("Suspend this account? They keep read access but can't post, comment, or message.")) {
      return;
    }

    const previous = current;
    setCurrent(next);
    setError(null);

    startTransition(async () => {
      try {
        await setUserSuspendedAction({ userId, suspended: next });
      } catch (err) {
        setCurrent(previous);
        setError(err instanceof Error ? err.message : "Couldn't update the account.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled || isPending}
        className={cn(
          "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
          current
            ? "border-success/40 text-success hover:bg-success/10"
            : "border-destructive/40 text-destructive hover:bg-destructive/10"
        )}
      >
        {isPending && <Loader2 className="h-3 w-3 animate-spin" />}
        {current ? "Reinstate" : "Suspend"}
      </button>
      {error && <span className="max-w-48 text-right text-[10px] text-destructive">{error}</span>}
    </div>
  );
}


/** Owner-only grant of the verified badge. */
export function UserVerifiedControl({
  userId,
  verified,
  disabled = false,
}: {
  userId: string;
  verified: boolean;
  disabled?: boolean;
}) {
  const [current, setCurrent] = useState(verified);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onToggle() {
    const next = !current;
    const previous = current;
    setCurrent(next);
    setError(null);

    startTransition(async () => {
      try {
        await setUserVerifiedAction({ userId, verified: next });
      } catch (err) {
        setCurrent(previous);
        setError(err instanceof Error ? err.message : "Couldn't update verification.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled || isPending}
        aria-pressed={current}
        className={cn(
          "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
          current
            ? "border-accent/40 bg-accent/10 text-accent hover:bg-accent/20"
            : "border-border text-muted hover:border-border-strong hover:text-foreground"
        )}
      >
        {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <BadgeCheck className="h-3.5 w-3.5" />}
        {current ? "Verified" : "Verify"}
      </button>
      {error && <span className="max-w-48 text-right text-[10px] text-destructive">{error}</span>}
    </div>
  );
}
