"use server";

import { revalidatePath } from "next/cache";
import type { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canModerate, isOwner, requireModerator, requireOwner } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { MEDIA_BUCKET } from "@/lib/upload";
import {
  communityInputSchema,
  setUserRoleSchema,
  setUserVerifiedSchema,
  suspendUserSchema,
} from "@/lib/validations/admin";

/**
 * Every action here re-checks the caller's role on the server. Server Actions
 * are reachable by direct POST, so the absence of an "Admin" link in the UI
 * is not access control.
 */

// -----------------------------------------------------------------------------
// Users
// -----------------------------------------------------------------------------

/** Only the owner may change roles — admins cannot promote themselves or others. */
export async function setUserRoleAction(input: { userId: string; role: UserRole }) {
  const owner = await requireOwner();

  const parsed = setUserRoleSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid role.");

  if (parsed.data.userId === owner.id) {
    throw new Error("You can't change your own role.");
  }

  const target = await prisma.user.findUnique({
    where: { id: parsed.data.userId },
    select: { id: true, role: true },
  });
  if (!target) throw new Error("User not found.");

  // The owner account is not demotable from here. Combined with 'owner' being
  // absent from the schema, ownership is immutable through the API in both
  // directions — the only way to move it is a direct database change.
  if (target.role === "owner") {
    throw new Error("The owner's role can't be changed.");
  }

  await prisma.user.update({ where: { id: target.id }, data: { role: parsed.data.role } });

  revalidatePath("/admin/users");
}

/**
 * Grant or revoke the verified badge. Owner-only and entirely staff-driven:
 * there is no request a user can make to verify themselves, and the column is
 * not in the set `authenticated` may update, so PostgREST refuses it too.
 */
export async function setUserVerifiedAction(input: { userId: string; verified: boolean }) {
  await requireOwner();

  const parsed = setUserVerifiedSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid request.");

  const target = await prisma.user.findUnique({
    where: { id: parsed.data.userId },
    select: { id: true, role: true },
  });
  if (!target) throw new Error("User not found.");

  // The owner is verified by definition; unticking it would be a footgun.
  if (target.role === "owner" && !parsed.data.verified) {
    throw new Error("The owner is always verified.");
  }

  await prisma.user.update({
    where: { id: target.id },
    data: { verified: parsed.data.verified },
  });

  revalidatePath("/admin/users");
}

/** Suspend or reinstate an account. Admins and owners are not suspendable. */
export async function setUserSuspendedAction(input: { userId: string; suspended: boolean }) {
  const actor = await requireModerator();

  const parsed = suspendUserSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid request.");

  if (parsed.data.userId === actor.id) throw new Error("You can't suspend yourself.");

  const target = await prisma.user.findUnique({
    where: { id: parsed.data.userId },
    select: { id: true, role: true },
  });
  if (!target) throw new Error("User not found.");

  if (canModerate(target) && !isOwner(actor)) {
    throw new Error("Only the owner can suspend another admin.");
  }
  if (isOwner(target)) throw new Error("The owner can't be suspended.");

  await prisma.user.update({
    where: { id: target.id },
    data: { suspendedAt: parsed.data.suspended ? new Date() : null },
  });

  revalidatePath("/admin/users");
}

// -----------------------------------------------------------------------------
// Communities
// -----------------------------------------------------------------------------

export async function createCommunityAction(input: {
  name: string;
  tag: string;
  description?: string;
}) {
  await requireModerator();

  const parsed = communityInputSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid community.");

  const existing = await prisma.community.findUnique({ where: { name: parsed.data.name } });
  if (existing) throw new Error("A community with that name already exists.");

  await prisma.community.create({
    data: {
      name: parsed.data.name,
      tag: parsed.data.tag,
      description: parsed.data.description || null,
    },
  });

  revalidatePath("/admin/communities");
  revalidatePath("/communities");
}

export async function updateCommunityAction(input: {
  communityId: string;
  name: string;
  tag: string;
  description?: string;
}) {
  await requireModerator();

  const parsed = communityInputSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid community.");

  const clash = await prisma.community.findFirst({
    where: { name: parsed.data.name, id: { not: input.communityId } },
    select: { id: true },
  });
  if (clash) throw new Error("A community with that name already exists.");

  await prisma.community.update({
    where: { id: input.communityId },
    data: {
      name: parsed.data.name,
      tag: parsed.data.tag,
      description: parsed.data.description || null,
    },
  });

  revalidatePath("/admin/communities");
  revalidatePath("/communities");
  revalidatePath(`/communities/${input.communityId}`);
}

/**
 * Deleting a community detaches its posts rather than destroying them
 * (`Post.communityId` is ON DELETE SET NULL), so members don't lose work.
 */
export async function deleteCommunityAction(communityId: string) {
  await requireModerator();

  await prisma.community.delete({ where: { id: communityId } });

  revalidatePath("/admin/communities");
  revalidatePath("/communities");
}

// -----------------------------------------------------------------------------
// Content moderation
// -----------------------------------------------------------------------------

/** Removes any post, with its storage objects. Mirrors deletePostAction. */
export async function adminDeletePostAction(postId: string) {
  await requireModerator();

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true, imageUrls: true },
  });
  if (!post) return;

  await prisma.post.delete({ where: { id: postId } });

  const admin = createAdminClient();
  const paths = post.imageUrls
    .map((url) => url.split(`${MEDIA_BUCKET}/`)[1])
    .filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    await admin.storage.from(MEDIA_BUCKET).remove(paths).catch(() => {});
  }

  revalidatePath("/admin");
  revalidatePath("/feed");
  revalidatePath("/explore");
}

export async function adminDeleteCommentAction(commentId: string) {
  await requireModerator();

  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    select: { postId: true },
  });
  if (!comment) return;

  await prisma.comment.delete({ where: { id: commentId } });

  revalidatePath("/admin");
  revalidatePath(`/post/${comment.postId}`);
}
