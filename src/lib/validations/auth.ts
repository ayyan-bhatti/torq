import { z } from "zod";

// Usernames are stored and compared lowercase — @Ayyan and @ayyan are the same
// handle, the way they are on Instagram. A unique index on lower(username)
// backs this up for rows inserted by the auth trigger.
export const usernameSchema = z
  .string()
  .trim()
  .min(3, "At least 3 characters")
  .max(20, "At most 20 characters")
  .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers, and underscores only")
  .transform((v) => v.toLowerCase());

export const fullNameSchema = z
  .string()
  .trim()
  .min(1, "Enter your name")
  .max(50, "At most 50 characters");

export const signupSchema = z.object({
  fullName: fullNameSchema,
  email: z.email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters").max(72),
  username: usernameSchema,
});
export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});
export type LoginInput = z.infer<typeof loginSchema>;

/** The 6-digit code emailed on signup. */
export const verifyCodeSchema = z.object({
  email: z.email(),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code"),
});
export type VerifyCodeInput = z.infer<typeof verifyCodeSchema>;

/** Collected at /welcome by accounts that arrived through Google. */
export const onboardingSchema = z.object({
  username: usernameSchema,
  fullName: fullNameSchema,
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;
