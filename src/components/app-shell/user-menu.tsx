"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Settings, LogOut, ChevronsUpDown } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { signOutAction } from "@/lib/actions/auth-actions";

export function UserMenu({
  user,
}: {
  user: { username: string; avatarUrl: string | null };
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      {open && (
        <div className="absolute bottom-14 left-0 z-50 w-full min-w-56 overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl shadow-black/50 animate-fade-in">
          <Link
            href={`/u/${user.username}`}
            onClick={() => setOpen(false)}
            className="block px-4 py-3 text-sm text-foreground transition-colors hover:bg-white/5"
          >
            View profile
          </Link>
          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-4 py-3 text-sm text-foreground transition-colors hover:bg-white/5"
          >
            <Settings className="h-4 w-4" /> Settings
          </Link>
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full cursor-pointer items-center gap-2 border-t border-border px-4 py-3 text-left text-sm text-destructive transition-colors hover:bg-white/5"
            >
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center gap-2.5 rounded-full p-1.5 pr-3 text-left transition-colors hover:bg-white/5"
      >
        <Avatar src={user.avatarUrl} username={user.username} size="sm" />
        <span className="flex-1 truncate text-sm font-medium text-foreground">@{user.username}</span>
        <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted" />
      </button>
    </div>
  );
}
