import { z } from "zod";

/** Sending a post into one or more DM threads. */
export const sharePostToUsersSchema = z.object({
  postId: z.uuid(),
  recipientIds: z
    .array(z.uuid())
    .min(1, "Pick at least one person")
    .max(10, "You can share with up to 10 people at once"),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
});
export type SharePostToUsersInput = z.infer<typeof sharePostToUsersSchema>;

/** Boosting a post onto your own feed, with an optional quote. */
export const repostSchema = z.object({
  postId: z.uuid(),
  caption: z.string().trim().max(2200).optional().or(z.literal("")),
});
export type RepostInput = z.infer<typeof repostSchema>;
