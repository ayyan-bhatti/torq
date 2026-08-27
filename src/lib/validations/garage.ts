import { z } from "zod";

export const carSchema = z.object({
  make: z.string().trim().min(1, "Required").max(50),
  model: z.string().trim().min(1, "Required").max(50),
  year: z.coerce
    .number()
    .int()
    .min(1900, "Enter a valid year")
    .max(new Date().getFullYear() + 1, "Enter a valid year"),
  trim: z.string().trim().max(50).optional().or(z.literal("")),
  mods: z.array(z.string().trim().min(1).max(100)).max(100).default([]),
});
export type CarInput = z.infer<typeof carSchema>;

export const buildLogEntrySchema = z.object({
  carId: z.uuid(),
  title: z.string().trim().min(1, "Required").max(120),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  mileage: z.coerce.number().int().min(0).max(2_000_000).optional(),
  cost: z.coerce.number().min(0).max(10_000_000).optional(),
  imageUrls: z.array(z.url()).max(10).default([]),
});
export type BuildLogEntryInput = z.infer<typeof buildLogEntrySchema>;
