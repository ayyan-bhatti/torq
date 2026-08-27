import type { Metadata } from "next";
import { UserName } from "@/components/ui/verified-badge";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { sharedPostPreviewText } from "@/components/messages/shared-post-card";
import { formatRelativeTime, cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const user = await requireUser();

  const participants = await prisma.conversationParticipant.findMany({
    where: { userId: user.id },
    include: {
      conversation: {
        include: {
          participants: {
            where: { userId: { not: user.id } },
            include: { user: { select: { id: true, username: true, avatarUrl: true, verified: true } } },
          },
          messages: {
            orderBy: { createdAt: "desc" },
            take: 1,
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
          },
        },
      },
    },
  });

  const conversations = participants
    .map((p) => {
      const other = p.conversation.participants[0]?.user;
      const lastMessage = p.conversation.messages[0];
      const unread =
        lastMessage && lastMessage.senderId !== user.id && (!p.lastReadAt || lastMessage.createdAt > p.lastReadAt);
      return {
        id: p.conversation.id,
        other,
        lastMessage,
        unread,
        sortAt: lastMessage?.createdAt ?? p.conversation.createdAt,
      };
    })
    .filter((c) => c.other)
    .sort((a, b) => b.sortAt.getTime() - a.sortAt.getTime());

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 md:px-8 md:py-14">
      <PageHeader
        title="Messages"
        meta={
          <span className="label">
            {conversations.length} {conversations.length === 1 ? "thread" : "threads"}
          </span>
        }
      />

      {conversations.length === 0 ? (
        <EmptyState
          icon={MessageCircle}
          title="No conversations yet"
          description="Message someone from their profile, or share a build straight into a chat."
        />
      ) : (
        <ul className="flex flex-col divide-y divide-border border-b border-border">
          {conversations.map((c) => {
            const preview = c.lastMessage
              ? c.lastMessage.sharedPostId
                ? sharedPostPreviewText(c.lastMessage.sharedPost)
                : c.lastMessage.body
              : "Say hello";

            return (
              <li key={c.id}>
                <Link
                  href={`/messages/${c.id}`}
                  className="group flex items-center gap-4 py-4 transition-colors hover:bg-white/[0.03]"
                >
                  <Avatar src={c.other!.avatarUrl} username={c.other!.username} size="md" />

                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-sm transition-colors group-hover:text-accent",
                        c.unread ? "font-semibold text-foreground" : "font-medium text-foreground"
                      )}
                    >
                      <UserName username={c.other!.username} verified={c.other!.verified} />
                    </p>
                    <p
                      className={cn(
                        "truncate text-xs",
                        c.unread ? "text-foreground" : "text-muted"
                      )}
                    >
                      {preview}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    {c.lastMessage && (
                      <span className="numeric text-[11px] text-dim">
                        {formatRelativeTime(c.lastMessage.createdAt)}
                      </span>
                    )}
                    {c.unread && <span className="h-2 w-2 rounded-full bg-accent" />}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
