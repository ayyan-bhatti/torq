import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Search, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { EmptyState } from "@/components/ui/empty-state";
import { CommunityJoinButton } from "@/components/community-join-button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Communities" };

const TAGS = ["JDM", "Muscle", "EV", "Off-Road", "Euro", "Track"];

export default async function CommunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tag?: string }>;
}) {
  const { q, tag } = await searchParams;
  const viewer = await getCurrentUser();

  const communities = await prisma.community.findMany({
    where: {
      AND: [
        tag ? { tag } : {},
        q ? { name: { contains: q, mode: "insensitive" } } : {},
      ],
    },
    include: {
      _count: { select: { members: true } },
      members: viewer ? { where: { userId: viewer.id }, select: { userId: true } } : false,
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 md:px-8 md:py-14">
      <PageHeader
        label="Find your people"
        title="Communities"
        meta={<span className="label">{communities.length} groups</span>}
      >
        <form className="mt-5" action="/communities">
          {tag && <input type="hidden" name="tag" value={tag} />}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
            <Input name="q" defaultValue={q} placeholder="Search communities…" className="pl-10" />
          </div>
        </form>
      </PageHeader>

      <div className="mb-6 flex flex-wrap gap-2">
        <Link
          href="/communities"
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-sm font-medium",
            !tag ? "border-accent bg-accent/15 text-accent" : "border-border text-muted hover:text-foreground"
          )}
        >
          All
        </Link>
        {TAGS.map((t) => (
          <Link
            key={t}
            href={`/communities?tag=${encodeURIComponent(t)}`}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm font-medium",
              tag === t ? "border-accent bg-accent/15 text-accent" : "border-border text-muted hover:text-foreground"
            )}
          >
            {t}
          </Link>
        ))}
      </div>

      {communities.length === 0 ? (
        <EmptyState icon={Users} title="No communities found" description="Try a different search or tag." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {communities.map((community) => (
            <div key={community.id} className="overflow-hidden rounded-2xl border border-border bg-surface">
              <Link href={`/communities/${community.id}`} className="block">
                <div className="relative h-24 bg-gradient-to-br from-accent/20 to-surface-elevated">
                  {community.coverImageUrl && <Image src={community.coverImageUrl} alt={community.name} fill className="object-cover" />}
                </div>
              </Link>
              <div className="p-4">
                <div className="mb-1 flex items-start justify-between gap-2">
                  <Link href={`/communities/${community.id}`}>
                    <p className="font-display font-semibold hover:underline">{community.name}</p>
                  </Link>
                  <CommunityJoinButton
                    communityId={community.id}
                    initialJoined={Boolean(viewer && community.members.length > 0)}
                    isAuthenticated={Boolean(viewer)}
                  />
                </div>
                {community.description && <p className="mb-2 line-clamp-2 text-sm text-muted">{community.description}</p>}
                <p className="text-xs text-muted">{community._count.members} members</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
