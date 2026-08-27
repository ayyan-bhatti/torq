"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveUser, requireUser } from "@/lib/auth";
import { sendMessageSchema } from "@/lib/validations/message";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { createNotification } from "@/lib/notifications";
import { findOrCreateConversation } from "@/lib/conversations";

/** Finds (or creates) the 1:1 conversation between the viewer and another user. */
export async function startConversationAction(targetUserId: string) {
  const user = await requireActiveUser();
  if (user.id === targetUserId) throw new Error("You can't message yourself.");

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) throw new Error("User not found.");

  const conversationId = await findOrCreateConversation(user.id, targetUserId);

  redirect(`/messages/${conversationId}`);
}

export async function sendMessageAction(input: { conversationId: string; body: string }) {
  const user = await requireActiveUser();

  const { success } = await rateLimit({ key: `message-send:${user.id}`, ...RATE_LIMITS.messageSend });
  if (!success) throw new Error("You're sending messages too fast. Slow down.");

  const parsed = sendMessageSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid message.");

  const participant = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId: parsed.data.conversationId, userId: user.id } },
  });
  if (!participant) throw new Error("You're not part of this conversation.");

  const message = await prisma.message.create({
    data: { conversationId: parsed.data.conversationId, senderId: user.id, body: parsed.data.body },
  });

  await prisma.conversationParticipant.update({
    where: { conversationId_userId: { conversationId: parsed.data.conversationId, userId: user.id } },
    data: { lastReadAt: new Date() },
  });

  await notifyNewMessage(parsed.data.conversationId, user.id);

  revalidatePath(`/messages/${parsed.data.conversationId}`);
  return message;
}

/**
 * Notify the other participants that a thread has new activity.
 *
 * Deliberately coalesced: one unread "new_message" notification per
 * conversation per recipient. Without this, a back-and-forth chat buries
 * every other notification under one row per message.
 */
async function notifyNewMessage(conversationId: string, senderId: string) {
  const otherParticipants = await prisma.conversationParticipant.findMany({
    where: { conversationId, userId: { not: senderId } },
    select: { userId: true },
  });

  await Promise.all(
    otherParticipants.map(async (p) => {
      const alreadyPending = await prisma.notification.findFirst({
        where: { userId: p.userId, conversationId, type: "new_message", read: false },
        select: { id: true },
      });
      if (alreadyPending) return;

      await createNotification({
        userId: p.userId,
        actorId: senderId,
        type: "new_message",
        conversationId,
      });
    })
  );
}

// Read-state bookkeeping, invoked while the thread renders — deliberately
// uses requireUser so a suspended account can still open its own messages.
export async function markConversationReadAction(conversationId: string) {
  const user = await requireUser();
  await prisma.conversationParticipant.updateMany({
    where: { conversationId, userId: user.id },
    data: { lastReadAt: new Date() },
  });

  // Opening the thread *is* reading the message, so retire the matching
  // notifications too — otherwise the bell keeps a badge for a thread the
  // user is actively looking at.
  await prisma.notification.updateMany({
    where: { userId: user.id, conversationId, type: "new_message", read: false },
    data: { read: true },
  });
}
