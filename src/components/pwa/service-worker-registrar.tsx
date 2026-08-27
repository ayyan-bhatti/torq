"use client";

import { useEffect } from "react";

/**
 * Registers the service worker once the page has settled.
 *
 * Deliberately deferred to the load event: registering during hydration
 * competes with the first paint for bandwidth on exactly the slow connections
 * the cache is meant to help. Skipped in development, where a caching worker
 * only fights hot reload.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // A failed registration must never break the page — the app works
        // perfectly well without a cache.
      });
    };

    if (document.readyState === "complete") {
      register();
      return;
    }

    window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
