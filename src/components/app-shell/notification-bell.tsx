"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { syncRealtimeAuth } from "@/lib/supabase/realtime-auth";
import { cn, formatRelativeTime } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Spinner } from "@/components/ui/spinner";
import { notificationHref, notificationText } from "@/lib/notification-copy";
import {
  fetchRecentNotifications,
  markAllNotificationsRead,
} from "@/app/(app)/notifications/actions";

type NotificationList = Awaited<ReturnType<typeof fetchRecentNotifications>>;

export function NotificationBell({
  userId,
  initialUnreadCount,
  variant = "icon",
}: {
  userId: string;
  initialUnreadCount: number;
  variant?: "icon" | "inline";
}) {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(initialUnreadCount);
  const [items, setItems] = useState<NotificationList | null>(null);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;

    syncRealtimeAuth(supabase).then(() => {
      if (cancelled) return;
      channel = supabase
        .channel(`notifications:${userId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
          () => setUnread((c) => c + 1)
        )
        .subscribe();
    });

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [userId]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next && items === null) {
      startTransition(async () => {
        const data = await fetchRecentNotifications();
        setItems(data);
      });
    }
    if (next && unread > 0) {
      setUnread(0);
      startTransition(() => markAllNotificationsRead());
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={toggleOpen}
        className={cn(
          "relative flex cursor-pointer items-center gap-3 rounded-full text-muted transition-colors hover:text-foreground",
          variant === "icon" ? "h-10 w-10 justify-center hover:bg-white/5" : "w-full text-[15px] font-medium"
        )}
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" strokeWidth={1.75} />
        {variant === "inline" && "Notifications"}
        {unread > 0 && (
          <span
            className={cn(
              "flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground",
              variant === "icon" && "absolute -right-0.5 -top-0.5"
            )}
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-12 z-50 max-h-[28rem] w-80 overflow-y-auto rounded-2xl border border-border bg-surface shadow-2xl shadow-black/50 animate-fade-in md:left-auto md:right-0">
          <div className="sticky top-0 flex items-center justify-between border-b border-border bg-surface px-4 py-3">
            <p className="font-display text-sm font-semibold">Notifications</p>
            <Link
              href="/notifications"
              className="text-xs text-muted hover:text-foreground"
              onClick={() => setOpen(false)}
            >
              View all
            </Link>
          </div>

          {isPending && !items ? (
            <div className="flex justify-center py-10">
              <Spinner className="text-muted" />
            </div>
          ) : items && items.length > 0 ? (
            <ul>
              {items.map((n) => (
                <li key={n.id}>
                  <Link
                    href={notificationHref(n)}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm transition-colors hover:bg-white/5"
                  >
                    <Avatar src={n.actor?.avatarUrl} username={n.actor?.username ?? "?"} size="sm" />
                    <span className="flex-1 text-foreground">
                      {notificationText(n.type, n.actor?.username ?? "Someone")}
                    </span>
                    <span className="shrink-0 text-xs text-muted">{formatRelativeTime(n.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-10 text-center text-sm text-muted">You&apos;re all caught up.</p>
          )}
        </div>
      )}
    </div>
  );
}
