import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CommunityManager } from "@/components/admin/community-manager";

export default async function AdminCommunitiesPage() {
  await requireModerator();

  const communities = await prisma.community.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      tag: true,
      description: true,
      _count: { select: { members: true, posts: true } },
    },
  });

  return <CommunityManager communities={communities} />;
}
