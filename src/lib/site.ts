/**
 * Absolute origin for the running deployment. Needed by the Metadata API to
 * turn relative OG image paths into the absolute URLs crawlers require.
 *
 * Order: an explicit override, then Vercel's per-deployment host, then the
 * local dev server.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");

  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;

  return "http://localhost:3000";
}

/** "1 like" / "2 likes" — avoids the "1 likes" that reads as a bug. */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export const SITE_NAME = "Torq";
export const SITE_DESCRIPTION =
  "The social platform for car enthusiasts — show off your build, log every mod, and find your community.";
