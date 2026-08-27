"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveUser, requireActiveUserOrError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { uploadImage, uploadImages, UploadValidationError } from "@/lib/upload";
import { carSchema, buildLogEntrySchema } from "@/lib/validations/garage";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export interface CarActionState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

function parseModsField(raw: FormDataEntryValue | null): string[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  return raw
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean)
    .slice(0, 100);
}

export async function createCarAction(_prev: CarActionState, formData: FormData): Promise<CarActionState> {
  const { ok, user, error: suspended } = await requireActiveUserOrError();
  if (!ok) return { error: suspended };

  const { success } = await rateLimit({ key: `car-write:${user.id}`, ...RATE_LIMITS.generalWrite });
  if (!success) return { error: "Too many changes. Try again shortly." };

  const parsed = carSchema.safeParse({
    make: formData.get("make"),
    model: formData.get("model"),
    year: formData.get("year"),
    trim: formData.get("trim"),
    mods: parseModsField(formData.get("mods")),
  });
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  let coverImageUrl: string | null = null;
  const coverFile = formData.get("coverImage");
  if (coverFile instanceof File && coverFile.size > 0) {
    const supabase = await createClient();
    try {
      coverImageUrl = await uploadImage({ supabase, file: coverFile, prefix: `cars/${user.id}` });
    } catch (error) {
      return { error: error instanceof UploadValidationError ? error.message : "Failed to upload cover photo." };
    }
  }

  const car = await prisma.car.create({
    data: { ...parsed.data, trim: parsed.data.trim || null, userId: user.id, coverImageUrl },
  });

  revalidatePath("/garage");
  redirect(`/cars/${car.id}`);
}

export async function updateCarAction(carId: string, _prev: CarActionState, formData: FormData): Promise<CarActionState> {
  const { ok, user, error: suspended } = await requireActiveUserOrError();
  if (!ok) return { error: suspended };

  const existing = await prisma.car.findUnique({ where: { id: carId } });
  if (!existing || existing.userId !== user.id) return { error: "Car not found." };

  const parsed = carSchema.safeParse({
    make: formData.get("make"),
    model: formData.get("model"),
    year: formData.get("year"),
    trim: formData.get("trim"),
    mods: parseModsField(formData.get("mods")),
  });
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  let coverImageUrl = existing.coverImageUrl;
  const coverFile = formData.get("coverImage");
  if (coverFile instanceof File && coverFile.size > 0) {
    const supabase = await createClient();
    try {
      coverImageUrl = await uploadImage({ supabase, file: coverFile, prefix: `cars/${user.id}` });
    } catch (error) {
      return { error: error instanceof UploadValidationError ? error.message : "Failed to upload cover photo." };
    }
  }

  await prisma.car.update({
    where: { id: carId },
    data: { ...parsed.data, trim: parsed.data.trim || null, coverImageUrl },
  });

  revalidatePath("/garage");
  revalidatePath(`/cars/${carId}`);
  redirect(`/cars/${carId}`);
}

export async function deleteCarAction(carId: string) {
  const user = await requireActiveUser();
  const car = await prisma.car.findUnique({ where: { id: carId } });
  if (!car || car.userId !== user.id) throw new Error("Car not found.");

  await prisma.car.delete({ where: { id: carId } });
  revalidatePath("/garage");
  redirect("/garage");
}

export interface BuildLogActionState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

export async function createBuildLogEntryAction(
  _prev: BuildLogActionState,
  formData: FormData
): Promise<BuildLogActionState> {
  const { ok, user, error: suspended } = await requireActiveUserOrError();
  if (!ok) return { error: suspended };

  const { success } = await rateLimit({ key: `buildlog-write:${user.id}`, ...RATE_LIMITS.generalWrite });
  if (!success) return { error: "Too many changes. Try again shortly." };

  const carId = formData.get("carId");
  if (typeof carId !== "string") return { error: "Invalid car." };

  const car = await prisma.car.findUnique({ where: { id: carId } });
  if (!car || car.userId !== user.id) return { error: "Car not found." };

  const files = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);

  const parsed = buildLogEntrySchema.safeParse({
    carId,
    title: formData.get("title"),
    description: formData.get("description"),
    mileage: formData.get("mileage") || undefined,
    cost: formData.get("cost") || undefined,
    imageUrls: [],
  });
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  let imageUrls: string[] = [];
  if (files.length > 0) {
    const supabase = await createClient();
    try {
      imageUrls = await uploadImages({ supabase, files, prefix: `build-logs/${user.id}` });
    } catch (error) {
      return { error: error instanceof UploadValidationError ? error.message : "Failed to upload images." };
    }
  }

  await prisma.buildLogEntry.create({
    data: {
      carId,
      userId: user.id,
      title: parsed.data.title,
      description: parsed.data.description || null,
      mileage: parsed.data.mileage ?? null,
      cost: parsed.data.cost ?? null,
      imageUrls,
    },
  });

  revalidatePath(`/cars/${carId}`);
  redirect(`/cars/${carId}`);
}

export async function deleteBuildLogEntryAction(entryId: string) {
  const user = await requireActiveUser();
  const entry = await prisma.buildLogEntry.findUnique({ where: { id: entryId } });
  if (!entry || entry.userId !== user.id) throw new Error("Entry not found.");

  await prisma.buildLogEntry.delete({ where: { id: entryId } });
  revalidatePath(`/cars/${entry.carId}`);
}
