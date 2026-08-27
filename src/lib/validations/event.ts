import { z } from "zod";

export const createEventSchema = z.object({
  title: z.string().trim().min(1, "Required").max(120),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  location: z.string().trim().max(200).optional().or(z.literal("")),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  startTime: z.coerce.date(),
});
export type CreateEventInput = z.infer<typeof createEventSchema>;
