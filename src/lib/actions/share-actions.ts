"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireActiveUser } from "@/lib/auth";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { createNotification } from "@/lib/notifications";
import { findOrCreateConversation } from "@/lib/conversations";
import { repostSchema, sharePostToUsersSchema } from "@/lib/validations/share";

/**
 * Sends a post into a 1:1 DM thread with each recipient, creating the thread
 * if it doesn't exist yet. The optional note rides along as the message body.
 */
export async function sharePostToUsersAction(input: {
  postId: string;
  recipientIds: string[];
  note?: string;
}) {
  const user = await requireActiveUser();

  const { success } = await rateLimit({ key: `post-share:${user.id}`, ...RATE_LIMITS.messageSend });
  if (!success) throw new Error("You're sharing too fast. Slow down.");

  const parsed = sharePostToUsersSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid share.");

  const { postId, note } = parsed.data;
  // Drop self and duplicates — sharing to yourself isn't a thing.
  const recipientIds = [...new Set(parsed.data.recipientIds)].filter((id) => id !== user.id);
  if (recipientIds.length === 0) throw new Error("Pick at least one person to share with.");

  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
  if (!post) throw new Error("Post not found.");

  const recipients = await prisma.user.findMany({
    where: { id: { in: recipientIds } },
    select: { id: true },
  });
  if (recipients.length === 0) throw new Error("Those users no longer exist.");

  // Sequential rather than parallel: findOrCreateConversation is
  // read-then-write, and two shares to the same new thread would otherwise
  // race into two conversations.
  for (const recipient of recipients) {
    const conversationId = await findOrCreateConversation(user.id, recipient.id);

    await prisma.message.create({
      data: {
        conversationId,
        senderId: user.id,
        body: note ?? "",
        sharedPostId: postId,
      },
    });

    await prisma.conversationParticipant.update({
      where: { conversationId_userId: { conversationId, userId: user.id } },
      data: { lastReadAt: new Date() },
    });

    await createNotification({
      userId: recipient.id,
      actorId: user.id,
      type: "new_message",
      conversationId,
      postId,
    });
  }

  revalidatePath("/messages");
  return { sharedWith: recipients.length };
}

/** The people it makes sense to offer in the share sheet. */
export async function getShareTargetsAction(query?: string) {
  const user = await requireActiveUser();
  const trimmed = query?.trim();

  // Anyone already in a thread with the viewer, plus everyone they follow.
  const [participants, following] = await Promise.all([
    prisma.conversationParticipant.findMany({
      where: { conversation: { participants: { some: { userId: user.id } } }, userId: { not: user.id } },
      select: { user: { select: { id: true, username: true, avatarUrl: true } } },
      take: 50,
    }),
    prisma.follow.findMany({
      where: { followerId: user.id },
      select: { following: { select: { id: true, username: true, avatarUrl: true } } },
      take: 100,
    }),
  ]);

  const byId = new Map<string, { id: string; username: string; avatarUrl: string | null }>();
  for (const p of participants) byId.set(p.user.id, p.user);
  for (const f of following) byId.set(f.following.id, f.following);

  let targets = [...byId.values()];

  if (trimmed) {
    const needle = trimmed.toLowerCase();
    const matching = targets.filter((t) => t.username.toLowerCase().includes(needle));

    // Fall back to a global lookup so you can share with someone you don't
    // already follow.
    if (matching.length === 0) {
      const found = await prisma.user.findMany({
        where: { username: { contains: trimmed, mode: "insensitive" }, id: { not: user.id } },
        select: { id: true, username: true, avatarUrl: true },
        take: 20,
      });
      return found;
    }
    targets = matching;
  }

  return targets.sort((a, b) => a.username.localeCompare(b.username)).slice(0, 30);
}

/** Boosts an existing post onto the viewer's own feed, with an optional quote. */
export async function repostAction(input: { postId: string; caption?: string }) {
  const user = await requireActiveUser();

  const { success } = await rateLimit({ key: `repost:${user.id}`, ...RATE_LIMITS.postCreate });
  if (!success) throw new Error("You're reposting too often. Try again in a few minutes.");

  const parsed = repostSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid repost.");

  const target = await prisma.post.findUnique({
    where: { id: parsed.data.postId },
    select: { id: true, userId: true, repostOfId: true },
  });
  if (!target) throw new Error("Post not found.");

  // Reposting a repost boosts the original, so chains never nest.
  const originalId = target.repostOfId ?? target.id;
  const original = target.repostOfId
    ? await prisma.post.findUnique({ where: { id: originalId }, select: { id: true, userId: true } })
    : { id: target.id, userId: target.userId };
  if (!original) throw new Error("The original post is gone.");

  if (original.userId === user.id) throw new Error("You can't repost your own post.");

  const existing = await prisma.post.findFirst({
    where: { userId: user.id, repostOfId: originalId },
    select: { id: true },
  });
  if (existing) throw new Error("You've already reposted this.");

  const repost = await prisma.post.create({
    data: {
      userId: user.id,
      repostOfId: originalId,
      caption: parsed.data.caption || null,
      imageUrls: [],
    },
    select: { id: true },
  });

  await createNotification({
    userId: original.userId,
    actorId: user.id,
    type: "post_repost",
    postId: originalId,
  });

  revalidatePath("/feed");
  revalidatePath(`/post/${originalId}`);
  revalidatePath(`/u/${user.username}`);
  return repost;
}

/** Removes the viewer's repost of a post. */
export async function undoRepostAction(postId: string) {
  const user = await requireActiveUser();

  const target = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true, repostOfId: true },
  });
  if (!target) return;

  const originalId = target.repostOfId ?? target.id;

  await prisma.post.deleteMany({ where: { userId: user.id, repostOfId: originalId } });

  revalidatePath("/feed");
  revalidatePath(`/post/${originalId}`);
  revalidatePath(`/u/${user.username}`);
}
