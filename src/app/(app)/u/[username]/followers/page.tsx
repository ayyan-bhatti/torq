import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { UserList } from "@/components/user-list";

export const metadata: Metadata = { title: "Followers" };

export default async function FollowersPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  const profile = await prisma.user.findUnique({
    where: { username },
    select: {
      followers: {
        orderBy: { createdAt: "desc" },
        select: { follower: { select: { id: true, username: true, avatarUrl: true, bio: true } } },
      },
    },
  });
  if (!profile) notFound();

  return (
    <div className="mx-auto max-w-lg px-4 py-6 md:py-10">
      <h1 className="mb-4 font-display text-xl font-semibold">Followers</h1>
      <UserList users={profile.followers.map((f) => f.follower)} emptyLabel="No followers yet" />
    </div>
  );
}
