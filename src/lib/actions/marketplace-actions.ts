"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveUser, requireActiveUserOrError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { uploadImages, UploadValidationError } from "@/lib/upload";
import { createListingSchema } from "@/lib/validations/marketplace";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export interface ListingActionState {
  error?: string;
}

export async function createListingAction(_prev: ListingActionState, formData: FormData): Promise<ListingActionState> {
  const { ok, user, error: suspended } = await requireActiveUserOrError();
  if (!ok) return { error: suspended };

  const { success } = await rateLimit({ key: `listing-create:${user.id}`, ...RATE_LIMITS.postCreate });
  if (!success) return { error: "Too many listings created. Try again later." };

  const files = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: "Add at least one photo." };
  if (files.length > 10) return { error: "Up to 10 photos per listing." };

  const parsed = createListingSchema.omit({ imageUrls: true }).safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    price: formData.get("price"),
    category: formData.get("category"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid listing." };

  const supabase = await createClient();
  let imageUrls: string[];
  try {
    imageUrls = await uploadImages({ supabase, files, prefix: `listings/${user.id}` });
  } catch (error) {
    return { error: error instanceof UploadValidationError ? error.message : "Failed to upload images." };
  }

  const listing = await prisma.marketplaceListing.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      description: parsed.data.description || null,
      price: parsed.data.price,
      category: parsed.data.category,
      imageUrls,
    },
  });

  revalidatePath("/marketplace");
  redirect(`/marketplace/${listing.id}`);
}

export async function markListingSoldAction(listingId: string) {
  const user = await requireActiveUser();
  const listing = await prisma.marketplaceListing.findUnique({ where: { id: listingId } });
  if (!listing || listing.userId !== user.id) throw new Error("Listing not found.");

  await prisma.marketplaceListing.update({ where: { id: listingId }, data: { status: "sold" } });
  revalidatePath(`/marketplace/${listingId}`);
  revalidatePath("/marketplace");
}

export async function relistListingAction(listingId: string) {
  const user = await requireActiveUser();
  const listing = await prisma.marketplaceListing.findUnique({ where: { id: listingId } });
  if (!listing || listing.userId !== user.id) throw new Error("Listing not found.");

  await prisma.marketplaceListing.update({ where: { id: listingId }, data: { status: "available" } });
  revalidatePath(`/marketplace/${listingId}`);
  revalidatePath("/marketplace");
}
