import "server-only";
import { prisma } from "@/lib/prisma";

/**
 * Resolves the 1:1 conversation between two users, creating it if needed.
 * "1:1" means exactly two participants — a group thread that happens to
 * contain both users is not reused.
 */
export async function findOrCreateConversation(userId: string, targetUserId: string): Promise<string> {
  const existing = await prisma.conversation.findFirst({
    where: {
      AND: [
        { participants: { some: { userId } } },
        { participants: { some: { userId: targetUserId } } },
      ],
    },
    select: { id: true, _count: { select: { participants: true } } },
  });

  if (existing && existing._count.participants === 2) return existing.id;

  return prisma.$transaction(async (tx) => {
    const conversation = await tx.conversation.create({ data: {} });
    await tx.conversationParticipant.createMany({
      data: [
        { conversationId: conversation.id, userId, lastReadAt: new Date() },
        { conversationId: conversation.id, userId: targetUserId },
      ],
    });
    return conversation.id;
  });
}
