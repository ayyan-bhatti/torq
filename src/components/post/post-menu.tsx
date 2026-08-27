"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Check, Link2, MoreHorizontal, ShieldAlert, Trash2 } from "lucide-react";
import { deletePostAction } from "@/lib/actions/post-actions";

export function PostMenu({
  postId,
  /** The viewer wrote this post. */
  isAuthor,
  /** The viewer is an admin/owner looking at someone else's post. */
  canModerate = false,
}: {
  postId: string;
  isAuthor: boolean;
  canModerate?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, []);

  async function onCopyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/post/${postId}`);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 1200);
    } catch {
      setOpen(false);
    }
  }

  function onDelete() {
    const message = isAuthor
      ? "Delete this post? This can't be undone."
      : "Remove this post as a moderator? This can't be undone.";
    if (!confirm(message)) return;
    startTransition(() => deletePostAction(postId));
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-white/5 hover:text-foreground"
        aria-label="Post options"
        aria-expanded={open}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {open && (
        <div className="absolute right-0 top-9 z-20 w-48 animate-scale-in overflow-hidden rounded-2xl border border-border bg-surface-elevated shadow-xl shadow-black/50">
          <button
            type="button"
            onClick={onCopyLink}
            className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-white/5"
          >
            {copied ? (
              <Check className="h-4 w-4 text-accent" />
            ) : (
              <Link2 className="h-4 w-4 text-muted" />
            )}
            {copied ? "Copied" : "Copy link"}
          </button>

          {(isAuthor || canModerate) && (
            <button
              type="button"
              onClick={onDelete}
              disabled={isPending}
              className="flex w-full cursor-pointer items-center gap-2.5 border-t border-border px-3.5 py-2.5 text-left text-sm text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
            >
              {isAuthor ? <Trash2 className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
              {isAuthor ? "Delete" : "Remove as admin"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
