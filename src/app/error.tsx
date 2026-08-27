"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

/**
 * Route-level error boundary. Without this, any thrown Server Component or
 * Server Action error renders Next's unstyled white fallback — jarring in a
 * dark app, and it tells the user nothing.
 */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <span className="label mb-6 block">Something stalled</span>

      <h1 className="font-display text-headline font-semibold tracking-tight">
        That didn&apos;t go through
      </h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
        An unexpected error came back from the server. Try again — if it keeps
        happening, the details below help track it down.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-accent-foreground transition-transform hover:scale-[1.02]"
        >
          <RotateCcw className="h-4 w-4" />
          Try again
        </button>
        <Link
          href="/feed"
          className="inline-flex h-11 items-center justify-center rounded-full border border-border px-6 text-sm font-medium transition-colors hover:border-border-strong hover:bg-white/5"
        >
          Back to the feed
        </Link>
      </div>

      {error.digest && (
        <p className="numeric mt-8 text-[11px] text-dim">Reference {error.digest}</p>
      )}
    </div>
  );
}
