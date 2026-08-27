import "server-only";
import { prisma } from "@/lib/prisma";
import type { NotificationType } from "@prisma/client";

interface CreateNotificationInput {
  userId: string;
  actorId?: string | null;
  type: NotificationType;
  postId?: string;
  commentId?: string;
  eventId?: string;
  conversationId?: string;
}

/** Fire-and-forget notification write; never let it fail the parent action. */
export async function createNotification(input: CreateNotificationInput) {
  if (input.actorId && input.actorId === input.userId) return;
  try {
    await prisma.notification.create({ data: input });
  } catch (error) {
    console.error("Failed to create notification", error);
  }
}
