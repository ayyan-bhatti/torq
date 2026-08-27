"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Settings, LogOut, Bell, ShieldCheck } from "lucide-react";
import { primaryNavItems, mobileTabItems } from "@/lib/nav-items";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { signOutAction } from "@/lib/actions/auth-actions";

interface MobileNavProps {
  user: { id: string; username: string; avatarUrl: string | null; canModerate: boolean } | null;
}

export function MobileNav({ user }: MobileNavProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-md md:hidden">
        <Link href={user ? "/feed" : "/"} className="font-display text-lg font-bold tracking-tight">
          Tor<span className="text-accent">q</span>
        </Link>
        <div className="flex items-center gap-1">
          {user && (
            <Link
              href="/notifications"
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-white/5 hover:text-foreground"
            >
              <Bell className="h-5 w-5" strokeWidth={1.75} />
            </Link>
          )}
          <button
            onClick={() => setDrawerOpen(true)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-white/5 hover:text-foreground"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="absolute right-0 top-0 flex h-full w-72 flex-col border-l border-border bg-surface p-4 animate-fade-in">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-lg font-bold">Menu</span>
              <button
                onClick={() => setDrawerOpen(false)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-white/5"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {user && (
              <Link
                href={`/u/${user.username}`}
                onClick={() => setDrawerOpen(false)}
                className="mb-3 flex items-center gap-3 rounded-xl border border-border p-3"
              >
                <Avatar src={user.avatarUrl} username={user.username} size="sm" />
                <span className="text-sm font-medium">@{user.username}</span>
              </Link>
            )}

            <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
              {primaryNavItems.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      active ? "bg-surface-elevated text-foreground" : "text-muted hover:bg-white/5 hover:text-foreground"
                    )}
                  >
                    <item.icon className="h-5 w-5" strokeWidth={1.75} />
                    {item.label}
                  </Link>
                );
              })}

              {/* Staff only. The route 404s for everyone else regardless. */}
              {user?.canModerate && (
                <Link
                  href="/admin"
                  onClick={() => setDrawerOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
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
              <div className="space-y-1 border-t border-border pt-3">
                <Link
                  href="/settings"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-white/5 hover:text-foreground"
                >
                  <Settings className="h-4 w-4" /> Settings
                </Link>
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-destructive hover:bg-white/5"
                  >
                    <LogOut className="h-4 w-4" /> Log out
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-2 border-t border-border pt-3">
                <Link
                  href="/login"
                  onClick={() => setDrawerOpen(false)}
                  className="block rounded-full border border-border px-4 py-2.5 text-center text-sm font-medium"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setDrawerOpen(false)}
                  className="block rounded-full bg-accent px-4 py-2.5 text-center text-sm font-semibold text-accent-foreground"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {user && (
        <nav className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-border bg-background/95 backdrop-blur-md md:hidden">
          {mobileTabItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium",
                  active ? "text-accent" : "text-muted"
                )}
              >
                <item.icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
                {item.label}
              </Link>
            );
          })}
          <Link href="/post/new" className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium text-muted">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-foreground">+</span>
            New
          </Link>
        </nav>
      )}
    </>
  );
}
