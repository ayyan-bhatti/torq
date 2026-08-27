import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { Users } from "lucide-react";
import { UserName } from "@/components/ui/verified-badge";

export function UserList({
  users,
  emptyLabel,
}: {
  users: {
    id: string;
    username: string;
    avatarUrl: string | null;
    bio: string | null;
    verified?: boolean;
  }[];
  emptyLabel: string;
}) {
  if (users.length === 0) {
    return <EmptyState icon={Users} title={emptyLabel} />;
  }

  return (
    <ul className="divide-y divide-border">
      {users.map((user) => (
        <li key={user.id}>
          <Link href={`/u/${user.username}`} className="flex items-center gap-3 py-3 transition-colors hover:bg-white/5">
            <Avatar src={user.avatarUrl} username={user.username} size="md" />
            <div className="min-w-0">
              <p className="text-sm font-medium">
                <UserName username={user.username} verified={user.verified} />
              </p>
              {user.bio && <p className="truncate text-xs text-muted">{user.bio}</p>}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
