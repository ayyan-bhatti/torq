import type { Metadata } from "next";
import Link from "next/link";
import { Compass } from "lucide-react";
import { canModerate, requireUser } from "@/lib/auth";
import { fetchFeedPage } from "@/lib/queries/feed-queries";
import { FeedList } from "@/components/post/feed-list";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Home" };

export default async function FeedPage() {
  const user = await requireUser();

  // First page is rendered on the server so the feed has content in the initial
  // HTML; everything after it streams in through the client list.
  const { posts, nextCursor } = await fetchFeedPage(user.id);

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 md:px-8 md:py-14">
      <PageHeader
        title="The Feed"
        meta={<span className="label hidden sm:block">{today}</span>}
        className="mb-10"
      />

      {posts.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="Your feed is quiet"
          description="Follow other builders or explore public posts to fill your feed."
          action={
            <Link
              href="/explore"
              className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-accent-foreground transition-transform hover:scale-[1.02]"
            >
              Explore builds
            </Link>
          }
        />
      ) : (
        <FeedList
          initialPosts={posts}
          initialCursor={nextCursor}
          currentUserId={user.id}
          canModerate={canModerate(user)}
        />
      )}
    </div>
  );
}
