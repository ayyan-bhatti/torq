import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Camera } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, canModerate } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { CommunityJoinButton } from "@/components/community-join-button";
import { PostCard } from "@/components/post/post-card";
import { postCardSelect, attachViewerState } from "@/lib/queries/post-queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ communityId: string }>;
}): Promise<Metadata> {
  const { communityId } = await params;
  const community = await prisma.community.findUnique({ where: { id: communityId }, select: { name: true } });
  return { title: community?.name ?? "Community" };
}

export default async function CommunityDetailPage({
  params,
}: {
  params: Promise<{ communityId: string }>;
}) {
  const { communityId } = await params;
  const viewer = await getCurrentUser();

  const community = await prisma.community.findUnique({
    where: { id: communityId },
    include: {
      _count: { select: { members: true } },
      members: viewer ? { where: { userId: viewer.id }, select: { userId: true } } : false,
    },
  });
  if (!community) notFound();

  const posts = await prisma.post.findMany({
    where: { communityId },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: postCardSelect,
  });
  const postsWithLikes = await attachViewerState(posts, viewer?.id);

  return (
    <div className="mx-auto max-w-xl px-4 py-6 md:py-8">
      <div className="mb-6 rounded-2xl border border-border bg-surface p-5">
        <div className="mb-2 flex items-start justify-between gap-3">
          <div>
            <Badge variant="accent">{community.tag}</Badge>
            <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">{community.name}</h1>
          </div>
          <CommunityJoinButton
            communityId={community.id}
            initialJoined={Boolean(viewer && community.members.length > 0)}
            isAuthenticated={Boolean(viewer)}
          />
        </div>
        {community.description && <p className="mb-2 text-sm text-muted">{community.description}</p>}
        <p className="text-xs text-muted">{community._count.members} members</p>
      </div>

      {postsWithLikes.length === 0 ? (
        <EmptyState icon={Camera} title="No posts yet" description="Be the first to post in this community." />
      ) : (
        <div className="flex flex-col gap-6">
          {postsWithLikes.map((post, i) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={viewer?.id}
              isAuthenticated={Boolean(viewer)}
              canModerate={canModerate(viewer)}
              index={i}
            />
          ))}
        </div>
      )}
    </div>
  );
}
