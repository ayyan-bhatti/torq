"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireActiveUser } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export async function followUserAction(targetUserId: string) {
  const user = await requireActiveUser();
  if (user.id === targetUserId) throw new Error("You can't follow yourself.");

  const { success } = await rateLimit({ key: `follow:${user.id}`, ...RATE_LIMITS.followAction });
  if (!success) throw new Error("Too many follow actions. Slow down.");

  const target = await prisma.user.findUnique({ where: { id: targetUserId }, select: { username: true } });
  if (!target) throw new Error("User not found.");

  await prisma.follow.upsert({
    where: { followerId_followingId: { followerId: user.id, followingId: targetUserId } },
    create: { followerId: user.id, followingId: targetUserId },
    update: {},
  });

  await createNotification({
    userId: targetUserId,
    actorId: user.id,
    type: "new_follower",
  });

  revalidatePath(`/u/${target.username}`);
}

export async function unfollowUserAction(targetUserId: string) {
  const user = await requireActiveUser();

  const target = await prisma.user.findUnique({ where: { id: targetUserId }, select: { username: true } });

  await prisma.follow.deleteMany({
    where: { followerId: user.id, followingId: targetUserId },
  });

  if (target) revalidatePath(`/u/${target.username}`);
}
