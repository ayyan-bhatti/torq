"use client";

import { useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { adminDeleteCommentAction, adminDeletePostAction } from "@/lib/actions/admin-actions";

function DeleteButton({
  onConfirm,
  confirmMessage,
  label,
}: {
  onConfirm: () => Promise<void>;
  confirmMessage: string;
  label: string;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      aria-label={label}
      title={label}
      onClick={() => {
        if (!confirm(confirmMessage)) return;
        startTransition(async () => {
          await onConfirm();
        });
      }}
      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-dim transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
    >
      {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
    </button>
  );
}

export function AdminDeletePostButton({ postId }: { postId: string }) {
  return (
    <DeleteButton
      label="Remove post"
      confirmMessage="Remove this post? This deletes it for everyone and can't be undone."
      onConfirm={() => adminDeletePostAction(postId)}
    />
  );
}

export function AdminDeleteCommentButton({ commentId }: { commentId: string }) {
  return (
    <DeleteButton
      label="Remove comment"
      confirmMessage="Remove this comment? This can't be undone."
      onConfirm={() => adminDeleteCommentAction(commentId)}
    />
  );
}
