import "server-only";
import { notFound, redirect } from "next/navigation";
import type { User, UserRole } from "@prisma/client";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export async function getAuthUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/** The app-level profile row (public.users) for the signed-in user, or null. */
export async function getCurrentUser() {
  const authUser = await getAuthUser();
  if (!authUser) return null;
  return prisma.user.findUnique({ where: { id: authUser.id } });
}

/**
 * Use in Server Actions / Server Components that require a signed-in user.
 *
 * Accounts that arrived through OAuth hold a generated placeholder username
 * until they pick one, so they are diverted to /welcome before they can reach
 * anything else. Use requireUserPendingOnboarding() on /welcome itself, which
 * would otherwise redirect to itself forever.
 */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.onboardedAt) redirect("/welcome");
  return user;
}

/** Signed in, but not yet through the username picker. Only /welcome uses this. */
export async function requireUserPendingOnboarding() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

// -----------------------------------------------------------------------------
// Roles
//
// Every one of these runs on the server against the DB row, never against
// anything the client sends. `role` is also not client-writable at the
// database level — see the column-level grants in the roles migration.
// -----------------------------------------------------------------------------

/**
 * Roles allowed to moderate other people's content and reach the control room.
 *
 * Owner only, by product decision: the admin panel, the moderation tools and
 * the role controls are all a single owner-held privilege. The 'admin' role
 * still exists in the enum and can be assigned, but it currently confers no
 * elevated permission anywhere — treat it as a label until that changes.
 */
const MODERATOR_ROLES: ReadonlySet<UserRole> = new Set<UserRole>(["owner"]);

/** May remove other people's posts and comments, and open /admin. */
export function canModerate(user: Pick<User, "role"> | null | undefined): boolean {
  return Boolean(user && MODERATOR_ROLES.has(user.role));
}

export function isOwner(user: Pick<User, "role"> | null | undefined): boolean {
  return user?.role === "owner";
}

export function isSuspended(user: Pick<User, "suspendedAt"> | null | undefined): boolean {
  return Boolean(user?.suspendedAt);
}

/** Thrown when a suspended account attempts a write. */
export class SuspendedAccountError extends Error {
  constructor() {
    super("Your account is suspended, so you can't post or message right now.");
    this.name = "SuspendedAccountError";
  }
}

/**
 * Require a signed-in user who is allowed to write. Suspended accounts keep
 * read access but are refused every mutation.
 */
export async function requireActiveUser() {
  const user = await requireUser();
  if (isSuspended(user)) throw new SuspendedAccountError();
  return user;
}

/**
 * Same check, but for actions that report failures through `useActionState`
 * instead of throwing. Returns the error message rather than letting the
 * throw escape as an unstyled framework error page.
 *
 * Non-suspension throws (notably redirect()) are deliberately re-thrown.
 */
export async function requireActiveUserOrError(): Promise<
  | { ok: true; user: Awaited<ReturnType<typeof requireUser>>; error?: undefined }
  | { ok: false; user?: undefined; error: string }
> {
  try {
    return { ok: true, user: await requireActiveUser() };
  } catch (error) {
    if (error instanceof SuspendedAccountError) return { ok: false, error: error.message };
    throw error;
  }
}

/**
 * Require moderation rights. Responds with a 404 rather than a 403 so the
 * existence of admin routes isn't advertised to ordinary users.
 *
 * This is the server-side boundary: every admin page AND every admin Server
 * Action calls it independently, so hitting an action directly without going
 * through the UI is refused just the same.
 */
export async function requireModerator() {
  const user = await requireUser();
  if (!canModerate(user)) notFound();
  return user;
}

/** Require the owner specifically — for actions admins must not perform. */
export async function requireOwner() {
  const user = await requireUser();
  if (!isOwner(user)) notFound();
  return user;
}
