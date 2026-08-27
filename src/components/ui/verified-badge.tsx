import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
} as const;

/**
 * The verified check, shown next to a username wherever one appears.
 *
 * Drawn as a filled seal rather than a bare tick so it still reads at 14px and
 * can't be mistaken for a UI affordance. The badge is never rendered from
 * client-supplied state — callers pass the `verified` column straight through.
 */
export function VerifiedBadge({
  size = "sm",
  className,
}: {
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("shrink-0 text-accent", SIZES[size], className)}
      role="img"
      aria-label="Verified account"
    >
      <title>Verified account</title>
      <path
        fill="currentColor"
        d="M12 1.5l2.6 2.1 3.3-.4 1 3.2 2.9 1.7-1.3 3.1 1.3 3.1-2.9 1.7-1 3.2-3.3-.4L12 22.5l-2.6-2.1-3.3.4-1-3.2L2.2 16l1.3-3.1L2.2 9.8l2.9-1.7 1-3.2 3.3.4L12 1.5z"
      />
      <path
        fill="none"
        stroke="var(--color-accent-foreground)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.2 12.2l2.6 2.6 5-5.2"
      />
    </svg>
  );
}

/**
 * The Owner tag. Distinct from the verified check on purpose: verification says
 * "this is really them", ownership says "this person runs Torq".
 */
export function OwnerTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5",
        "text-[11px] font-medium uppercase tracking-wider text-accent",
        className
      )}
    >
      <ShieldCheck className="h-3 w-3" />
      Owner
    </span>
  );
}

/**
 * Username plus whichever marks apply. Keeping this in one place is what stops
 * the badge appearing on the profile but being forgotten in comments or search.
 */
export function UserName({
  username,
  verified = false,
  className,
  badgeSize = "sm",
  prefix = true,
}: {
  username: string;
  verified?: boolean;
  className?: string;
  badgeSize?: keyof typeof SIZES;
  prefix?: boolean;
}) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1", className)}>
      <span className="truncate">
        {prefix ? "@" : ""}
        {username}
      </span>
      {verified && <VerifiedBadge size={badgeSize} />}
    </span>
  );
}
