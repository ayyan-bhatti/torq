"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireActiveUser } from "@/lib/auth";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export async function joinCommunityAction(communityId: string) {
  const user = await requireActiveUser();

  const { success } = await rateLimit({ key: `community-join:${user.id}`, ...RATE_LIMITS.followAction });
  if (!success) throw new Error("Too many actions. Slow down.");

  const community = await prisma.community.findUnique({ where: { id: communityId } });
  if (!community) throw new Error("Community not found.");

  await prisma.communityMember.upsert({
    where: { communityId_userId: { communityId, userId: user.id } },
    create: { communityId, userId: user.id },
    update: {},
  });

  revalidatePath(`/communities/${communityId}`);
  revalidatePath("/communities");
}

export async function leaveCommunityAction(communityId: string) {
  const user = await requireActiveUser();
  await prisma.communityMember.deleteMany({ where: { communityId, userId: user.id } });
  revalidatePath(`/communities/${communityId}`);
  revalidatePath("/communities");
}
