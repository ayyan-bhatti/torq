import Link from "next/link";
import { Search } from "lucide-react";
import { isOwner, requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import {
  UserRoleControl,
  UserSuspendControl,
  UserVerifiedControl,
} from "@/components/admin/user-controls";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { formatRelativeTime } from "@/lib/utils";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const actor = await requireModerator();
  const { q } = await searchParams;
  const query = q?.trim();

  const users = await prisma.user.findMany({
    where: query
      ? {
          OR: [
            { username: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: [{ role: "desc" }, { createdAt: "desc" }],
    take: 100,
    select: {
      id: true,
      username: true,
      email: true,
      avatarUrl: true,
      role: true,
      verified: true,
      suspendedAt: true,
      createdAt: true,
      _count: { select: { posts: true, followers: true } },
    },
  });

  const actorIsOwner = isOwner(actor);

  return (
    <div className="flex flex-col gap-6">
      <form method="get" className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
        <Input name="q" defaultValue={query} placeholder="Search username or email" className="pl-9" />
      </form>

      {!actorIsOwner && (
        <p className="text-xs text-dim">
          Role changes are restricted to the owner. You can suspend and reinstate regular members.
        </p>
      )}

      {users.length === 0 ? (
        <p className="text-sm text-dim">No members match that search.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border border-y border-border">
          {users.map((user) => {
            const suspended = Boolean(user.suspendedAt);
            const isSelf = user.id === actor.id;

            return (
              <li key={user.id} className="flex flex-wrap items-center gap-4 py-4">
                <Avatar src={user.avatarUrl} username={user.username} size="md" />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/u/${user.username}`}
                      className="text-sm font-medium transition-colors hover:text-accent"
                    >
                      @{user.username}
                    </Link>
                    {user.verified && <VerifiedBadge size="sm" />}
                    {user.role !== "user" && (
                      <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-accent">
                        {user.role}
                      </span>
                    )}
                    {suspended && (
                      <span className="rounded-full border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-destructive">
                        Suspended
                      </span>
                    )}
                  </div>
                  <p className="numeric truncate text-xs text-dim">
                    {user.email} · {user._count.posts} posts · joined{" "}
                    {formatRelativeTime(user.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {actorIsOwner && !isSelf && user.role !== "owner" && (
                    <UserRoleControl userId={user.id} role={user.role} />
                  )}
                  {actorIsOwner && (
                    <UserVerifiedControl
                      userId={user.id}
                      verified={user.verified}
                      disabled={user.role === "owner"}
                    />
                  )}
                  {!isSelf && user.role !== "owner" && (
                    <UserSuspendControl
                      userId={user.id}
                      suspended={suspended}
                      // Only the owner may act on another admin.
                      disabled={user.role === "admin" && !actorIsOwner}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
