"use client";

import { useEffect, useState, useTransition } from "react";
import { Check, Link2, Loader2, Repeat2, Search, Send, Share2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { getShareTargetsAction, repostAction, sharePostToUsersAction } from "@/lib/actions/share-actions";
import { cn } from "@/lib/utils";

interface ShareTarget {
  id: string;
  username: string;
  avatarUrl: string | null;
}

type Mode = "menu" | "send" | "repost";

export function ShareSheet({
  open,
  onClose,
  postId,
  postUrl,
  canRepost,
  hasReposted,
  onRepostChange,
}: {
  open: boolean;
  onClose: () => void;
  postId: string;
  postUrl: string;
  /** False for your own posts — you can't boost yourself. */
  canRepost: boolean;
  hasReposted: boolean;
  onRepostChange?: (reposted: boolean) => void;
}) {
  // ShareButton mounts this only while open, so state resets naturally on
  // each open — no synchronising effect needed.
  const [mode, setMode] = useState<Mode>("menu");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onCopyLink() {
    try {
      await navigator.clipboard.writeText(postUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy the link.");
    }
  }

  async function onNativeShare() {
    try {
      await navigator.share({ title: "A build on Torq", url: postUrl });
      onClose();
    } catch {
      // The user dismissing the OS share sheet lands here too — not an error.
    }
  }

  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === "send" ? "Send to" : mode === "repost" ? "Repost" : "Share"}
      description={mode === "menu" ? "Send this build to someone, or put it on your feed." : undefined}
    >
      {mode === "menu" && (
        <div className="p-2">
          <SheetRow
            icon={copied ? Check : Link2}
            label={copied ? "Link copied" : "Copy link"}
            onClick={onCopyLink}
            highlighted={copied}
          />

          {canNativeShare && <SheetRow icon={Share2} label="Share via…" onClick={onNativeShare} />}

          <SheetRow icon={Send} label="Send in a message" onClick={() => setMode("send")} />

          {canRepost &&
            (hasReposted ? (
              <UndoRepostRow postId={postId} onDone={() => { onRepostChange?.(false); onClose(); }} />
            ) : (
              <SheetRow icon={Repeat2} label="Repost to your feed" onClick={() => setMode("repost")} />
            ))}

          {error && <p className="px-3 py-2 text-xs text-destructive">{error}</p>}
        </div>
      )}

      {mode === "send" && <SendToPeople postId={postId} onDone={onClose} />}

      {mode === "repost" && (
        <RepostForm
          postId={postId}
          onDone={() => {
            onRepostChange?.(true);
            onClose();
          }}
          onCancel={() => setMode("menu")}
        />
      )}
    </Modal>
  );
}

function SheetRow({
  icon: Icon,
  label,
  onClick,
  highlighted,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  onClick: () => void;
  highlighted?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-medium transition-colors hover:bg-white/5",
        highlighted ? "text-accent" : "text-foreground"
      )}
    >
      <Icon className="h-4.5 w-4.5" strokeWidth={1.75} />
      {label}
    </button>
  );
}

function UndoRepostRow({ postId, onDone }: { postId: string; onDone: () => void }) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const { undoRepostAction } = await import("@/lib/actions/share-actions");
          await undoRepostAction(postId);
          onDone();
        })
      }
      className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-medium text-accent transition-colors hover:bg-white/5 disabled:opacity-50"
    >
      <Repeat2 className="h-4.5 w-4.5" strokeWidth={2} />
      Remove repost
    </button>
  );
}

function RepostForm({
  postId,
  onDone,
  onCancel,
}: {
  postId: string;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit() {
    setError(null);
    startTransition(async () => {
      try {
        await repostAction({ postId, caption: caption.trim() });
        onDone();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't repost.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-3 p-5">
      <Textarea
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        placeholder="Add a comment (optional)"
        rows={3}
        maxLength={2200}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={isPending}>
          Back
        </Button>
        <Button onClick={submit} disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Repeat2 className="h-4 w-4" />}
          Repost
        </Button>
      </div>
    </div>
  );
}

function SendToPeople({ postId, onDone }: { postId: string; onDone: () => void }) {
  const [targets, setTargets] = useState<ShareTarget[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Debounced so typing doesn't fire a server action per keystroke.
  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(() => {
      if (cancelled) return;
      setLoading(true);
      getShareTargetsAction(query)
        .then((result) => {
          if (!cancelled) setTargets(result);
        })
        .catch(() => {
          if (!cancelled) setError("Couldn't load your people.");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      try {
        await sharePostToUsersAction({ postId, recipientIds: [...selected], note: note.trim() });
        onDone();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't send.");
      }
    });
  }

  return (
    <div className="flex flex-col">
      <div className="border-b border-border px-4 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people"
            className="pl-9"
          />
        </div>
      </div>

      <div className="max-h-64 min-h-32 overflow-y-auto p-2">
        {loading ? (
          <div className="flex h-32 items-center justify-center text-muted">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : targets.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-muted">
            {query ? "No one matches that." : "Follow someone to share with them."}
          </p>
        ) : (
          targets.map((target) => {
            const isSelected = selected.has(target.id);
            return (
              <button
                key={target.id}
                type="button"
                onClick={() => toggle(target.id)}
                aria-pressed={isSelected}
                className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-white/5"
              >
                <Avatar src={target.avatarUrl} username={target.username} size="md" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">@{target.username}</span>
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                    isSelected ? "border-accent bg-accent text-accent-foreground" : "border-border-strong"
                  )}
                >
                  {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
              </button>
            );
          })
        )}
      </div>

      <div className="flex flex-col gap-3 border-t border-border p-4">
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a note (optional)"
          maxLength={1000}
        />
        {error && <p className="text-xs text-destructive">{error}</p>}
        <Button onClick={submit} disabled={isPending || selected.size === 0}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Send{selected.size > 0 ? ` to ${selected.size}` : ""}
        </Button>
      </div>
    </div>
  );
}
