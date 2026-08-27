import { z } from "zod";

export const createPostSchema = z.object({
  caption: z.string().trim().max(2200).optional().or(z.literal("")),
  carId: z.uuid().optional().or(z.literal("")),
  communityId: z.uuid().optional().or(z.literal("")),
  imageUrls: z.array(z.url()).min(1, "Add at least one photo").max(10, "Up to 10 photos"),
});
export type CreatePostInput = z.infer<typeof createPostSchema>;

export const createCommentSchema = z.object({
  postId: z.uuid(),
  body: z.string().trim().min(1, "Comment can't be empty").max(1000),
});
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
