/*
 * Torq service worker — v1.
 *
 * Scope is deliberately narrow: cache the static shell so the app opens
 * offline and repeat visits paint instantly, and stay entirely out of the way
 * of everything else. Feed data, auth, uploads and Server Actions are never
 * cached, because serving a stale post or a stale session is worse than
 * showing the offline page.
 */

const VERSION = "torq-v1";
const SHELL_CACHE = `${VERSION}-shell`;

/* Only assets that are safe to serve stale and useful on a cold start. */
const SHELL_ASSETS = [
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-192.png",
  "/icons/maskable-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      // One bad URL must not fail the whole install, so add individually.
      await Promise.allSettled(SHELL_ASSETS.map((url) => cache.add(url)));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

/** Immutable build output — safe to serve from cache forever. */
function isBuildAsset(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/");
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Anything that changes state, or is not a plain GET, goes straight to the
  // network. This is what keeps Server Actions and auth off the cache path.
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache authentication, the search endpoint, or any API response.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;

  // Cache-first for immutable assets: hashed filenames mean a hit is always
  // correct, and a miss populates the cache for next time.
  if (isBuildAsset(url)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;

        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(SHELL_CACHE);
          cache.put(request, response.clone());
        }
        return response;
      })()
    );
    return;
  }

  // Page navigations: network-first, because a stale page is a stale feed.
  // Falling back to the offline page is the only thing the cache is for here.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          return (await caches.match("/offline")) ?? Response.error();
        }
      })()
    );
  }
});
