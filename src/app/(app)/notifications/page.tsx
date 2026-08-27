import type { Metadata } from "next";
import Link from "next/link";
import { Bell } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { notificationHref, notificationText } from "@/lib/notification-copy";
import { formatRelativeTime, cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { actor: { select: { id: true, username: true, avatarUrl: true } } },
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Mark as read without revalidatePath — the page is already rendering
  // fresh data this request, and revalidatePath is a Server Action-only
  // API that errors if invoked during render.
  await prisma.notification.updateMany({
    where: { userId: user.id, read: false },
    data: { read: true },
  });

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 md:px-8 md:py-14">
      <PageHeader
        title="Activity"
        meta={unreadCount > 0 ? <span className="label text-accent">{unreadCount} new</span> : undefined}
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Nothing yet"
          description="Likes, comments, reposts, follows, and RSVPs will show up here."
        />
      ) : (
        <ul className="flex flex-col divide-y divide-border border-b border-border">
          {notifications.map((n) => (
            <li key={n.id}>
              <Link
                href={notificationHref(n)}
                className={cn(
                  "group relative flex items-center gap-4 py-4 pl-4 transition-colors hover:bg-white/[0.03]",
                  !n.read && "bg-accent/[0.04]"
                )}
              >
                {/* Unread marker as a rule, not a dot — keeps the column aligned. */}
                <span
                  className={cn(
                    "absolute left-0 top-1/2 h-8 w-0.5 -translate-y-1/2 rounded-full transition-colors",
                    n.read ? "bg-transparent" : "bg-accent"
                  )}
                  aria-hidden
                />

                <Avatar
                  src={n.actor?.avatarUrl}
                  username={n.actor?.username ?? "?"}
                  size="md"
                />

                <p className="flex-1 text-sm leading-snug text-foreground">
                  {notificationText(n.type, n.actor?.username ?? "Someone")}
                </p>

                <time className="numeric shrink-0 text-[11px] text-dim">
                  {formatRelativeTime(n.createdAt)}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
