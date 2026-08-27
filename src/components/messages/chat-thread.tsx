"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SendHorizontal } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { syncRealtimeAuth } from "@/lib/supabase/realtime-auth";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { SharedPostCard, type SharedPostPreview } from "@/components/messages/shared-post-card";
import { sendMessageAction } from "@/lib/actions/message-actions";
import { cn, formatRelativeTime } from "@/lib/utils";

interface Message {
  id: string;
  body: string;
  senderId: string;
  createdAt: string | Date;
  sharedPost?: SharedPostPreview | null;
}

/** Group consecutive messages from the same sender within a few minutes. */
const GROUPING_WINDOW_MS = 5 * 60 * 1000;

export function ChatThread({
  conversationId,
  currentUserId,
  otherUser,
  initialMessages,
}: {
  conversationId: string;
  currentUserId: string;
  otherUser: { username: string; avatarUrl: string | null };
  initialMessages: Message[];
}) {
  // Messages that arrived after this render — optimistic sends and Realtime
  // inserts. The server-rendered `initialMessages` stays the source of truth,
  // so a router.refresh() supersedes anything duplicated here rather than
  // needing to be synced back into state.
  const [liveMessages, setLiveMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [isPending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);
  const seenIds = useRef(new Set(initialMessages.map((m) => m.id)));
  const router = useRouter();

  const messages = useMemo(() => {
    const serverIds = new Set(initialMessages.map((m) => m.id));
    return [...initialMessages, ...liveMessages.filter((m) => !serverIds.has(m.id))];
  }, [initialMessages, liveMessages]);

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;

    syncRealtimeAuth(supabase).then(() => {
      if (cancelled) return;
      channel = supabase
        .channel(`messages:${conversationId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
          (payload) => {
            const row = payload.new as {
              id: string;
              body: string;
              sender_id: string;
              created_at: string;
              shared_post_id: string | null;
            };
            if (seenIds.current.has(row.id)) return;
            seenIds.current.add(row.id);

            // A shared post needs joined data the Realtime row doesn't carry,
            // so let the server re-render supply it.
            if (row.shared_post_id) {
              router.refresh();
              return;
            }

            setLiveMessages((prev) => [
              ...prev,
              { id: row.id, body: row.body, senderId: row.sender_id, createdAt: row.created_at },
            ]);
          }
        )
        .subscribe();
    });

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [conversationId, router]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const grouped = useMemo(
    () =>
      messages.map((message, i) => {
        const previous = messages[i - 1];
        const sameSender = previous?.senderId === message.senderId;
        const withinWindow =
          previous &&
          new Date(message.createdAt).getTime() - new Date(previous.createdAt).getTime() <
            GROUPING_WINDOW_MS;
        return { message, startsGroup: !sameSender || !withinWindow };
      }),
    [messages]
  );

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setDraft("");

    startTransition(async () => {
      try {
        const message = await sendMessageAction({ conversationId, body });
        seenIds.current.add(message.id);
        setLiveMessages((prev) => [
          ...prev,
          { id: message.id, body: message.body, senderId: message.senderId, createdAt: message.createdAt },
        ]);
      } catch {
        setDraft(body);
      }
    });
  }

  return (
    <div className="flex h-[calc(100dvh-8.5rem)] flex-col md:h-[calc(100dvh-4.5rem)]">
      <div className="flex-1 space-y-1 overflow-y-auto px-4 py-6">
        {messages.length === 0 && (
          <p className="py-12 text-center text-sm text-dim">
            No messages yet. Say something about the build.
          </p>
        )}

        {grouped.map(({ message, startsGroup }) => {
          const mine = message.senderId === currentUserId;
          return (
            <div
              key={message.id}
              className={cn(
                "flex items-end gap-2",
                mine && "flex-row-reverse",
                startsGroup ? "pt-4" : "pt-0.5"
              )}
            >
              <div className="w-8 shrink-0">
                {!mine && startsGroup && (
                  <Avatar src={otherUser.avatarUrl} username={otherUser.username} size="sm" />
                )}
              </div>

              <div className={cn("flex max-w-[78%] flex-col gap-1.5", mine && "items-end")}>
                {message.sharedPost && (
                  <SharedPostCard post={message.sharedPost} mine={mine} />
                )}

                {message.body && (
                  <div
                    className={cn(
                      "animate-scale-in rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
                      mine
                        ? "rounded-br-md bg-accent text-accent-foreground"
                        : "rounded-bl-md bg-surface-elevated text-foreground"
                    )}
                  >
                    <p className="whitespace-pre-wrap break-words">{message.body}</p>
                  </div>
                )}

                {startsGroup && (
                  <time className="numeric px-1 text-[10px] text-dim">
                    {formatRelativeTime(message.createdAt)}
                  </time>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={onSubmit}
        className="flex items-center gap-2 border-t border-border bg-background/80 p-3 backdrop-blur"
      >
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write a message…"
          maxLength={4000}
          className="flex-1 rounded-full"
        />
        <button
          type="submit"
          disabled={isPending || !draft.trim()}
          aria-label="Send message"
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent text-accent-foreground transition-transform hover:scale-105 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
        >
          <SendHorizontal className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
