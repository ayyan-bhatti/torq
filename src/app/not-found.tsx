import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <span className="label mb-6 block">Error 404</span>

      <p className="numeric text-[clamp(4rem,18vw,11rem)] font-semibold leading-none text-accent">
        404
      </p>

      <h1 className="mt-6 font-display text-headline font-semibold tracking-tight">
        Took a wrong turn
      </h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
        This page doesn&apos;t exist — or it did, and someone parted it out.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/feed"
          className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-6 text-sm font-semibold text-accent-foreground transition-transform hover:scale-[1.02]"
        >
          Back to the feed
        </Link>
        <Link
          href="/explore"
          className="inline-flex h-11 items-center justify-center rounded-full border border-border px-6 text-sm font-medium transition-colors hover:border-border-strong hover:bg-white/5"
        >
          Explore builds
        </Link>
      </div>
    </div>
  );
}
