"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireActiveUserOrError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { updateProfileSchema } from "@/lib/validations/profile";
import { uploadImage } from "@/lib/upload";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export interface SettingsActionState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
}

export async function updateProfileAction(
  _prev: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const { ok, user, error: suspended } = await requireActiveUserOrError();
  if (!ok) return { error: suspended };

  const { success: withinLimit } = await rateLimit({
    key: `profile-update:${user.id}`,
    ...RATE_LIMITS.generalWrite,
  });
  if (!withinLimit) return { error: "Too many updates. Try again shortly." };

  const parsed = updateProfileSchema.safeParse({
    username: formData.get("username"),
    fullName: formData.get("fullName"),
    bio: formData.get("bio"),
    location: formData.get("location"),
  });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }
  const { username, fullName, bio, location } = parsed.data;

  if (username !== user.username) {
    // Case-insensitive: taking @Ayyan when @ayyan exists is the same handle.
    const existing = await prisma.user.findFirst({
      where: { username: { equals: username, mode: "insensitive" }, NOT: { id: user.id } },
      select: { id: true },
    });
    if (existing) return { fieldErrors: { username: ["That username is taken"] } };
  }

  let avatarUrl = user.avatarUrl;
  const avatarFile = formData.get("avatar");
  if (avatarFile instanceof File && avatarFile.size > 0) {
    const supabase = await createClient();
    try {
      avatarUrl = await uploadImage({ supabase, file: avatarFile, prefix: `avatars/${user.id}` });
    } catch (error) {
      return { error: error instanceof Error ? error.message : "Failed to upload avatar." };
    }
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { username, fullName, bio: bio || null, location: location || null, avatarUrl },
  });

  revalidatePath("/settings");
  revalidatePath(`/u/${username}`);
  return { success: true };
}
