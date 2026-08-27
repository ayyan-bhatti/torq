"use client";

import { useState, useTransition } from "react";
import { UserName } from "@/components/ui/verified-badge";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatRelativeTime } from "@/lib/utils";
import { createCommentAction, deleteCommentAction } from "@/lib/actions/post-actions";

interface CommentUser {
  id: string;
  username: string;
  verified?: boolean;
  avatarUrl: string | null;
}

interface CommentItem {
  id: string;
  body: string;
  createdAt: Date | string;
  user: CommentUser;
}

export function CommentSection({
  postId,
  initialComments,
  currentUserId,
  isAuthenticated,
  canModerate = false,
}: {
  postId: string;
  initialComments: CommentItem[];
  currentUserId?: string;
  isAuthenticated: boolean;
  canModerate?: boolean;
}) {
  const [comments, setComments] = useState(initialComments);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    const trimmed = body.trim();
    if (!trimmed) return;
    setError(null);

    startTransition(async () => {
      try {
        const comment = await createCommentAction({ postId, body: trimmed });
        setComments((c) => [...c, comment]);
        setBody("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to post comment.");
      }
    });
  }

  function onDelete(commentId: string) {
    const previous = comments;
    setComments((c) => c.filter((item) => item.id !== commentId));

    startTransition(async () => {
      try {
        await deleteCommentAction(commentId);
      } catch {
        // Put it back if the server refused.
        setComments(previous);
        setError("Couldn't delete that comment.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={onSubmit} className="flex flex-col gap-2">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={isAuthenticated ? "Add a comment…" : "Log in to comment"}
          rows={2}
          maxLength={1000}
        />
        <div className="flex items-center justify-between gap-3">
          <span className="numeric text-xs text-dim">{body.length}/1000</span>
          <Button type="submit" size="sm" disabled={isPending || !body.trim()}>
            {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Post
          </Button>
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </form>

      {comments.length === 0 ? (
        <p className="text-sm text-dim">No comments yet. Be the first.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border border-t border-border">
          {comments.map((comment) => {
            const isOwn = comment.user.id === currentUserId;
            return (
              <li key={comment.id} className="group flex items-start gap-3 py-4">
                <Link href={`/u/${comment.user.username}`} className="shrink-0">
                  <Avatar src={comment.user.avatarUrl} username={comment.user.username} size="sm" />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <Link
                      href={`/u/${comment.user.username}`}
                      className="text-sm font-medium text-foreground hover:text-accent"
                    >
                      <UserName username={comment.user.username} verified={comment.user.verified} />
                    </Link>
                    <time className="numeric text-[11px] text-dim">
                      {formatRelativeTime(comment.createdAt)}
                    </time>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">
                    {comment.body}
                  </p>
                </div>

                {(isOwn || canModerate) && (
                  <button
                    type="button"
                    onClick={() => onDelete(comment.id)}
                    className="shrink-0 cursor-pointer text-dim opacity-0 transition-all hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
                    aria-label={isOwn ? "Delete comment" : "Remove comment as admin"}
                    title={isOwn ? "Delete" : "Remove as admin"}
                  >
                    {isOwn ? (
                      <Trash2 className="h-3.5 w-3.5" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
