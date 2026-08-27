import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { requireModerator } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin" };

/**
 * Gate for the whole /admin subtree. requireModerator() responds with a 404 for
 * everyone else, so the routes aren't discoverable. Each admin Server Action
 * re-checks independently — this layout is convenience, not the boundary.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireModerator();

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:px-8 md:py-14">
      <header className="mb-10">
        <span className="label mb-3 flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 text-accent" />
          {user.role === "owner" ? "Owner" : "Admin"} · @{user.username}
        </span>
        <h1 className="font-display text-headline font-semibold tracking-tight">Control Room</h1>

        <nav className="mt-6 flex gap-6 border-b border-border">
          <AdminTab href="/admin" label="Overview" />
          <AdminTab href="/admin/users" label="Users" />
          <AdminTab href="/admin/communities" label="Communities" />
        </nav>
      </header>

      {children}
    </div>
  );
}

function AdminTab({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="-mb-px border-b-2 border-transparent pb-3 text-sm font-medium text-muted transition-colors hover:border-border-strong hover:text-foreground"
    >
      {label}
    </Link>
  );
}
