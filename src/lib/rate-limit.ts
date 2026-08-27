import "server-only";
import { prisma } from "@/lib/prisma";

interface RateLimitOptions {
  /** Unique bucket key, e.g. `post-create:<userId>` or `login:<ip>`. */
  key: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Minimal fixed-window rate limiter backed by Postgres (`rate_limit_hits`).
 * Self-contained so the app doesn't need an external service like Upstash
 * Redis for this build; swap for a Redis-backed limiter if traffic grows.
 */
export async function rateLimit({ key, limit, windowSeconds }: RateLimitOptions): Promise<RateLimitResult> {
  const now = Date.now();
  const windowStart = new Date(now - windowSeconds * 1000);

  const count = await prisma.rateLimitHit.count({
    where: { key, createdAt: { gte: windowStart } },
  });

  if (count >= limit) {
    return { success: false, remaining: 0, retryAfterSeconds: windowSeconds };
  }

  await prisma.rateLimitHit.create({ data: { key } });

  // Opportunistically sweep old rows so the table doesn't grow unbounded.
  if (Math.random() < 0.02) {
    prisma.rateLimitHit
      .deleteMany({ where: { createdAt: { lt: new Date(now - 24 * 60 * 60 * 1000) } } })
      .catch(() => {});
  }

  return { success: true, remaining: limit - count - 1, retryAfterSeconds: 0 };
}

export function getClientIp(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0]!.trim();
  return headers.get("x-real-ip") ?? "unknown";
}

/** Common rate limit presets used across Server Actions / Route Handlers. */
export const RATE_LIMITS = {
  authAttempt: { limit: 10, windowSeconds: 15 * 60 },
  postCreate: { limit: 10, windowSeconds: 10 * 60 },
  commentCreate: { limit: 30, windowSeconds: 10 * 60 },
  followAction: { limit: 60, windowSeconds: 10 * 60 },
  messageSend: { limit: 60, windowSeconds: 10 * 60 },
  generalWrite: { limit: 30, windowSeconds: 10 * 60 },
} as const;
