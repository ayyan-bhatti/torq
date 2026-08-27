"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { Prisma } from "@prisma/client";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { getSiteUrl } from "@/lib/site";
import {
  signupSchema,
  loginSchema,
  verifyCodeSchema,
  onboardingSchema,
} from "@/lib/validations/auth";
import { rateLimit, getClientIp, RATE_LIMITS } from "@/lib/rate-limit";

export interface AuthActionState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

/** Prisma's unique-constraint code, raised when two signups race for a username. */
const UNIQUE_VIOLATION = "P2002";

export async function signUpAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const ip = getClientIp(await headers());
  const { success } = await rateLimit({ key: `signup:${ip}`, ...RATE_LIMITS.authAttempt });
  if (!success) return { error: "Too many attempts. Try again in a few minutes." };

  const parsed = signupSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    username: formData.get("username"),
    fullName: formData.get("fullName"),
  });
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }
  const { email, password, username, fullName } = parsed.data;

  if (await isUsernameTaken(username)) {
    return { fieldErrors: { username: ["That username is taken"] } };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username, full_name: fullName } },
  });

  if (error) {
    // The profile row is created by a database trigger, so a username that was
    // free a moment ago can still collide. Report it on the field rather than
    // as an opaque auth failure.
    if (/duplicate key|unique/i.test(error.message)) {
      return { fieldErrors: { username: ["That username is taken"] } };
    }
    return { error: error.message };
  }

  // With email confirmations on there is no session yet — the account stays
  // inert until the emailed code is verified.
  if (!data.session) {
    redirect(`/verify?email=${encodeURIComponent(email)}`);
  }

  redirect("/feed");
}

export async function verifyCodeAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const ip = getClientIp(await headers());
  const { success } = await rateLimit({ key: `verify:${ip}`, ...RATE_LIMITS.authAttempt });
  if (!success) return { error: "Too many attempts. Try again in a few minutes." };

  const parsed = verifyCodeSchema.safeParse({
    email: formData.get("email"),
    code: formData.get("code"),
  });
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.code,
    type: "signup",
  });

  if (error) {
    return { fieldErrors: { code: ["That code is incorrect or has expired"] } };
  }

  redirect("/feed");
}

export async function resendCodeAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const ip = getClientIp(await headers());
  const { success } = await rateLimit({ key: `resend:${ip}`, ...RATE_LIMITS.authAttempt });
  if (!success) return { error: "Too many attempts. Try again in a few minutes." };

  const email = formData.get("email");
  if (typeof email !== "string" || !email) return { error: "Missing email address." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email });
  if (error) return { error: error.message };

  return {};
}

export async function logInAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const ip = getClientIp(await headers());
  const { success } = await rateLimit({ key: `login:${ip}`, ...RATE_LIMITS.authAttempt });
  if (!success) return { error: "Too many attempts. Try again in a few minutes." };

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    // An unconfirmed account cannot sign in yet. Send them to finish the code
    // step instead of leaving them stuck on "incorrect password".
    if (/not confirmed/i.test(error.message)) {
      redirect(`/verify?email=${encodeURIComponent(parsed.data.email)}`);
    }
    return { error: "Incorrect email or password." };
  }

  const next = formData.get("next");
  redirect(typeof next === "string" && next.startsWith("/") ? next : "/feed");
}

/**
 * Starts Google sign-in. Supabase hands back the provider URL and the browser
 * follows it; the round trip lands on /auth/callback.
 */
export async function signInWithGoogleAction(formData: FormData): Promise<void> {
  const nextParam = formData.get("next");
  const next = typeof nextParam === "string" && nextParam.startsWith("/") ? nextParam : "/feed";

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  // Used directly as a <form action>, so there is no state to return to —
  // failures go back to /login the same way a failed callback does. This is
  // the path taken when the Google credentials are missing entirely.
  if (error || !data.url) {
    redirect(`/login?error=${encodeURIComponent("Google sign-in isn't available right now.")}`);
  }

  redirect(data.url);
}

/**
 * Finishes an OAuth signup. The trigger gave the account a placeholder
 * username; this is where the person replaces it with one they chose.
 */
export async function completeOnboardingAction(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const authUser = await getAuthUser();
  if (!authUser) redirect("/login");

  const parsed = onboardingSchema.safeParse({
    username: formData.get("username"),
    fullName: formData.get("fullName"),
  });
  if (!parsed.success) {
    return { fieldErrors: flattenIssues(parsed.error) };
  }
  const { username, fullName } = parsed.data;

  if (await isUsernameTaken(username, authUser.id)) {
    return { fieldErrors: { username: ["That username is taken"] } };
  }

  try {
    await prisma.user.update({
      where: { id: authUser.id },
      data: { username, fullName, onboardedAt: new Date() },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === UNIQUE_VIOLATION) {
      return { fieldErrors: { username: ["That username is taken"] } };
    }
    throw error;
  }

  redirect("/feed");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

/** Case-insensitive availability check, optionally ignoring the caller's own row. */
async function isUsernameTaken(username: string, exceptUserId?: string): Promise<boolean> {
  const match = await prisma.user.findFirst({
    where: {
      username: { equals: username, mode: "insensitive" },
      ...(exceptUserId ? { NOT: { id: exceptUserId } } : {}),
    },
    select: { id: true },
  });
  return match !== null;
}

/** Collapse Zod issues into the { field: messages } shape the forms expect. */
function flattenIssues(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    (out[key] ??= []).push(issue.message);
  }
  return out;
}
