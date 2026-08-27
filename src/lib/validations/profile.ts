import { z } from "zod";
import { usernameSchema, fullNameSchema } from "@/lib/validations/auth";

export const updateProfileSchema = z.object({
  username: usernameSchema,
  fullName: fullNameSchema,
  bio: z.string().trim().max(280, "At most 280 characters").optional().or(z.literal("")),
  location: z.string().trim().max(80).optional().or(z.literal("")),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
