import { PageHeader } from "@/components/ui/page-header";

/**
 * Feed skeleton.
 *
 * The image block reserves the same 4:5 box the real carousel uses, and the
 * text rows match the card's line heights, so when content arrives nothing
 * below it moves. Getting this wrong is worse than no skeleton at all.
 */
function PostCardSkeleton() {
  return (
    <article className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <div className="h-8 w-8 shrink-0 rounded-full bg-surface-elevated" />
        <div className="h-3 w-28 rounded bg-surface-elevated" />
        <div className="h-3 w-10 rounded bg-surface-elevated" />
      </div>

      <div className="aspect-[4/5] w-full rounded-2xl bg-surface-elevated" />

      <div className="flex items-center gap-4">
        <div className="h-6 w-12 rounded-full bg-surface-elevated" />
        <div className="h-6 w-12 rounded-full bg-surface-elevated" />
        <div className="h-6 w-12 rounded-full bg-surface-elevated" />
      </div>

      <div className="flex flex-col gap-2">
        <div className="h-3 w-3/4 rounded bg-surface-elevated" />
        <div className="h-3 w-1/2 rounded bg-surface-elevated" />
      </div>
    </article>
  );
}

export default function FeedLoading() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10 md:px-8 md:py-14">
      <PageHeader title="The Feed" className="mb-10" />

      {/* One pulse on the wrapper keeps every placeholder in phase; separate
          animations on each block read as flicker. */}
      <div className="flex animate-pulse flex-col gap-10" aria-hidden>
        <PostCardSkeleton />
        <PostCardSkeleton />
        <PostCardSkeleton />
      </div>

      <span className="sr-only" role="status">
        Loading your feed
      </span>
    </div>
  );
}
