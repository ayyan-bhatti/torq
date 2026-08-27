import type { Metadata } from "next";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = { title: "Offline" };

/**
 * Served by the service worker when a navigation fails with no network.
 * Deliberately static — it must render from cache with no data of its own.
 */
export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <WifiOff className="mb-5 h-9 w-9 text-dim" strokeWidth={1.5} />
      <p className="label mb-3 text-dim">No connection</p>
      <h1 className="mb-2 font-display text-headline font-semibold tracking-tight">
        You&apos;re offline
      </h1>
      <p className="max-w-sm text-sm leading-relaxed text-muted">
        Torq needs a connection to load builds. Your feed will be here when you&apos;re back.
      </p>
    </div>
  );
}
