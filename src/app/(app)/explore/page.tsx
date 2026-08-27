import type { Metadata } from "next";
import Link from "next/link";
import { Camera } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ExploreCard } from "@/components/post/explore-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Explore",
  description: "Every build on Torq, newest first — or sorted by what the community is loving.",
};

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string }>;
}) {
  const { sort } = await searchParams;
  const trending = sort === "trending";

  const posts = await prisma.post.findMany({
    orderBy: trending ? [{ likes: { _count: "desc" } }, { createdAt: "desc" }] : { createdAt: "desc" },
    take: 60,
    select: {
      id: true,
      imageUrls: true,
      caption: true,
      user: { select: { username: true } },
      car: { select: { make: true, model: true, year: true } },
      repostOf: { select: { id: true, imageUrls: true } },
      _count: { select: { likes: true, comments: true } },
    },
  });

  return (
    <div className="px-5 py-10 md:px-8 md:py-14">
      <PageHeader
        label="The archive"
        title="Explore"
        className="mb-10"
        meta={
          <div className="flex rounded-full border border-border p-1 text-sm">
            <SortLink href="/explore" label="Recent" active={!trending} />
            <SortLink href="/explore?sort=trending" label="Trending" active={trending} />
          </div>
        }
      />

      {posts.length === 0 ? (
        <EmptyState icon={Camera} title="No posts yet" description="Be the first to share a build." />
      ) : (
        <div className="columns-2 gap-4 sm:columns-3 lg:columns-4">
          {posts.map((post, i) => (
            <ExploreCard key={post.id} post={post} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}

function SortLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
        active ? "bg-surface-elevated text-foreground" : "text-muted hover:text-foreground"
      )}
    >
      {label}
    </Link>
  );
}
