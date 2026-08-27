import { z } from "zod";

// 'owner' is deliberately absent. Ownership is conferred by email inside the
// signup trigger and nowhere else, so there is no request — well-formed or
// otherwise — that can grant it.
export const setUserRoleSchema = z.object({
  userId: z.uuid(),
  role: z.enum(["user", "admin"]),
});
export type SetUserRoleInput = z.infer<typeof setUserRoleSchema>;

export const setUserVerifiedSchema = z.object({
  userId: z.uuid(),
  verified: z.boolean(),
});
export type SetUserVerifiedInput = z.infer<typeof setUserVerifiedSchema>;

export const suspendUserSchema = z.object({
  userId: z.uuid(),
  suspended: z.boolean(),
});
export type SuspendUserInput = z.infer<typeof suspendUserSchema>;

export const communityInputSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(60),
  tag: z.string().trim().min(1, "Tag is required").max(24),
  description: z.string().trim().max(500).optional().or(z.literal("")),
});
export type CommunityInput = z.infer<typeof communityInputSchema>;
