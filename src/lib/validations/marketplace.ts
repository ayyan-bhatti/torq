import { z } from "zod";

export const LISTING_CATEGORIES = [
  "Wheels & Tires",
  "Exterior",
  "Interior",
  "Engine & Drivetrain",
  "Suspension & Brakes",
  "Electronics",
  "Whole Car",
  "Other",
] as const;

export const createListingSchema = z.object({
  title: z.string().trim().min(1, "Required").max(120),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  price: z.coerce.number().min(0, "Must be 0 or more").max(10_000_000),
  category: z.enum(LISTING_CATEGORIES),
  imageUrls: z.array(z.url()).min(1, "Add at least one photo").max(10),
});
export type CreateListingInput = z.infer<typeof createListingSchema>;
