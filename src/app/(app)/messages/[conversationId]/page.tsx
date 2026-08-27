import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { ChatThread } from "@/components/messages/chat-thread";
import { markConversationReadAction } from "@/lib/actions/message-actions";

export const metadata: Metadata = { title: "Conversation" };

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  const user = await requireUser();

  const participant = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId: user.id } },
  });
  if (!participant) notFound();

  const [otherParticipant, messages] = await Promise.all([
    prisma.conversationParticipant.findFirst({
      where: { conversationId, userId: { not: user.id } },
      include: { user: { select: { username: true, avatarUrl: true } } },
    }),
    prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "asc" },
      include: {
        sharedPost: {
          select: {
            id: true,
            caption: true,
            imageUrls: true,
            user: { select: { username: true } },
            car: { select: { make: true, model: true, year: true } },
          },
        },
      },
    }),
  ]);

  if (!otherParticipant) notFound();

  await markConversationReadAction(conversationId);

  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col">
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-border bg-background/85 px-4 py-3 backdrop-blur">
        <Link
          href="/messages"
          aria-label="Back to messages"
          className="text-muted transition-colors hover:text-foreground md:hidden"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <Avatar src={otherParticipant.user.avatarUrl} username={otherParticipant.user.username} size="sm" />
        <div className="min-w-0">
          <Link
            href={`/u/${otherParticipant.user.username}`}
            className="block truncate text-sm font-medium transition-colors hover:text-accent"
          >
            @{otherParticipant.user.username}
          </Link>
          <span className="label">Direct message</span>
        </div>
      </div>

      <ChatThread
        conversationId={conversationId}
        currentUserId={user.id}
        otherUser={otherParticipant.user}
        initialMessages={messages}
      />
    </div>
  );
}
