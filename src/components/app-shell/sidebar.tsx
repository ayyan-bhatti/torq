"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, ShieldCheck } from "lucide-react";
import { primaryNavItems } from "@/lib/nav-items";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/components/app-shell/notification-bell";
import { UserMenu } from "@/components/app-shell/user-menu";

interface SidebarProps {
  user: { id: string; username: string; avatarUrl: string | null; canModerate: boolean } | null;
  initialUnreadCount: number;
}

export function Sidebar({ user, initialUnreadCount }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border px-4 py-6 md:flex">
      <Link href={user ? "/feed" : "/"} className="mb-8 flex items-center gap-2 px-2">
        <span className="font-display text-xl font-bold tracking-tight text-foreground">
          Tor<span className="text-accent">q</span>
        </span>
      </Link>

      <nav className="flex flex-1 flex-col gap-1">
        {primaryNavItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-full px-3 py-2.5 text-[15px] font-medium transition-colors",
                active ? "bg-surface-elevated text-foreground" : "text-muted hover:bg-white/5 hover:text-foreground"
              )}
            >
              <item.icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
              {item.label}
            </Link>
          );
        })}

        {user && (
          <div className="px-3 py-2.5">
            <NotificationBell initialUnreadCount={initialUnreadCount} userId={user.id} variant="inline" />
          </div>
        )}

        {/* Shown only to staff. The route itself 404s for everyone else. */}
        {user?.canModerate && (
          <Link
            href="/admin"
            className={cn(
              "mt-1 flex items-center gap-3 rounded-full px-3 py-2.5 text-[15px] font-medium transition-colors",
              pathname.startsWith("/admin")
                ? "bg-surface-elevated text-accent"
                : "text-muted hover:bg-white/5 hover:text-accent"
            )}
          >
            <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
            Admin
          </Link>
        )}
      </nav>

      {user ? (
        <>
          <Link
            href="/post/new"
            className="mb-4 flex h-11 items-center justify-center gap-2 rounded-full bg-accent text-sm font-semibold text-accent-foreground transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            New Post
          </Link>
          <UserMenu user={user} />
        </>
      ) : (
        <div className="space-y-2">
          <Link
            href="/login"
            className="flex h-11 items-center justify-center rounded-full border border-border text-sm font-medium text-foreground transition-colors hover:bg-white/5"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="flex h-11 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground transition-transform hover:scale-[1.02]"
          >
            Sign up
          </Link>
        </div>
      )}
    </aside>
  );
}
