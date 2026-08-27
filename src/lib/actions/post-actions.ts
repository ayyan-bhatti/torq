"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canModerate, requireActiveUser, requireActiveUserOrError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { uploadImages, UploadValidationError, MEDIA_BUCKET } from "@/lib/upload";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { createCommentSchema, createPostSchema } from "@/lib/validations/post";
import { createNotification } from "@/lib/notifications";

export interface PostActionState {
  error?: string;
}

export async function createPostAction(_prev: PostActionState, formData: FormData): Promise<PostActionState> {
  const { ok, user, error: suspended } = await requireActiveUserOrError();
  if (!ok) return { error: suspended };

  const { success } = await rateLimit({ key: `post-create:${user.id}`, ...RATE_LIMITS.postCreate });
  if (!success) return { error: "You're posting too often. Try again in a few minutes." };

  const files = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: "Add at least one photo." };
  if (files.length > 10) return { error: "Up to 10 photos per post." };

  const parsed = createPostSchema.omit({ imageUrls: true }).safeParse({
    caption: formData.get("caption") ?? "",
    carId: formData.get("carId") || "",
    communityId: formData.get("communityId") || "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid post." };

  const caption = parsed.data.caption;
  const carId = parsed.data.carId || undefined;
  const communityId = parsed.data.communityId || undefined;

  if (carId) {
    const car = await prisma.car.findUnique({ where: { id: carId } });
    if (!car || car.userId !== user.id) return { error: "Invalid car selected." };
  }
  if (communityId) {
    const community = await prisma.community.findUnique({ where: { id: communityId } });
    if (!community) return { error: "Invalid community selected." };
  }

  const supabase = await createClient();
  let imageUrls: string[];
  try {
    imageUrls = await uploadImages({ supabase, files, prefix: `posts/${user.id}` });
  } catch (error) {
    return { error: error instanceof UploadValidationError ? error.message : "Failed to upload images." };
  }

  const post = await prisma.post.create({
    data: { userId: user.id, carId: carId || null, communityId: communityId || null, caption: caption || null, imageUrls },
  });

  revalidatePath("/feed");
  revalidatePath("/explore");
  if (communityId) revalidatePath(`/communities/${communityId}`);
  redirect(`/post/${post.id}`);
}

export async function deletePostAction(postId: string) {
  const user = await requireActiveUser();
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) return;

  const isAuthor = post.userId === user.id;
  const moderating = !isAuthor && canModerate(user);
  if (!isAuthor && !moderating) throw new Error("You can only delete your own posts.");

  await prisma.post.delete({ where: { id: postId } });

  // Best-effort storage cleanup; RLS already scoped deletion to the owner above.
  const admin = createAdminClient();
  const paths = post.imageUrls
    .map((url) => url.split(`${MEDIA_BUCKET}/`)[1])
    .filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    await admin.storage.from(MEDIA_BUCKET).remove(paths).catch(() => {});
  }

  revalidatePath("/feed");
  revalidatePath("/explore");

  // An admin removing someone else's post stays where they are; only the
  // author gets bounced to their profile, since the page they were on is gone.
  if (moderating) {
    revalidatePath("/admin");
    return;
  }
  redirect(`/u/${user.username}`);
}

export async function toggleLikeAction(postId: string) {
  const user = await requireActiveUser();

  const { success } = await rateLimit({ key: `like:${user.id}`, ...RATE_LIMITS.generalWrite });
  if (!success) throw new Error("Too many actions. Slow down.");

  const post = await prisma.post.findUnique({ where: { id: postId }, select: { userId: true } });
  if (!post) throw new Error("Post not found.");

  const existing = await prisma.like.findUnique({
    where: { postId_userId: { postId, userId: user.id } },
  });

  if (existing) {
    await prisma.like.delete({ where: { id: existing.id } });
    return { liked: false };
  }

  await prisma.like.create({ data: { postId, userId: user.id } });
  await createNotification({ userId: post.userId, actorId: user.id, type: "post_like", postId });
  return { liked: true };
}

export async function createCommentAction(input: { postId: string; body: string }) {
  const user = await requireActiveUser();

  const { success } = await rateLimit({ key: `comment:${user.id}`, ...RATE_LIMITS.commentCreate });
  if (!success) throw new Error("You're commenting too fast. Slow down.");

  const parsed = createCommentSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid comment.");

  const post = await prisma.post.findUnique({ where: { id: parsed.data.postId }, select: { userId: true } });
  if (!post) throw new Error("Post not found.");

  const comment = await prisma.comment.create({
    data: { postId: parsed.data.postId, userId: user.id, body: parsed.data.body },
    include: { user: { select: { id: true, username: true, avatarUrl: true } } },
  });

  await createNotification({
    userId: post.userId,
    actorId: user.id,
    type: "post_comment",
    postId: parsed.data.postId,
    commentId: comment.id,
  });

  revalidatePath(`/post/${parsed.data.postId}`);
  return comment;
}

export async function deleteCommentAction(commentId: string) {
  const user = await requireActiveUser();
  const comment = await prisma.comment.findUnique({ where: { id: commentId } });
  if (!comment) return;
  if (comment.userId !== user.id && !canModerate(user)) {
    throw new Error("You can only delete your own comments.");
  }

  await prisma.comment.delete({ where: { id: commentId } });
  revalidatePath(`/post/${comment.postId}`);
}
