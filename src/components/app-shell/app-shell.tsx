import { getCurrentUser, canModerate } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Sidebar } from "@/components/app-shell/sidebar";
import { MobileNav } from "@/components/app-shell/mobile-nav";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const unreadCount = user
    ? await prisma.notification.count({ where: { userId: user.id, read: false } })
    : 0;

  const shellUser = user
    ? { id: user.id, username: user.username, avatarUrl: user.avatarUrl, canModerate: canModerate(user) }
    : null;

  return (
    <div className="mx-auto flex w-full max-w-7xl">
      <Sidebar user={shellUser} initialUnreadCount={unreadCount} />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <MobileNav user={shellUser} />
        <main className="min-w-0 flex-1 pb-20 md:pb-0">{children}</main>
      </div>
    </div>
  );
}
