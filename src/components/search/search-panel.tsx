"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, X, Loader2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { VerifiedBadge, OwnerTag } from "@/components/ui/verified-badge";
import type { SearchResults } from "@/lib/queries/search";
import { cn } from "@/lib/utils";

/** Long enough to collapse a burst of typing, short enough to feel live. */
const DEBOUNCE_MS = 250;
const MIN_QUERY_LENGTH = 2;

const EMPTY: SearchResults = { users: [], posts: [] };

export function SearchPanel({ autoFocus = false }: { autoFocus?: boolean }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  // Debouncing lives in the change handler rather than an effect: the trigger
  // is genuinely the keystroke, and driving it from an effect means resetting
  // state synchronously on every render pass that shortens the query.
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Tracks the in-flight request so a slow early keystroke can never overwrite
  // the results of a later one.
  const abortRef = useRef<AbortController | null>(null);

  const runSearch = useCallback(async (term: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(String(res.status));
      setResults((await res.json()) as SearchResults);
      setFailed(false);
    } catch (error) {
      // An abort is the expected outcome of typing another character.
      if ((error as Error).name === "AbortError") return;
      setFailed(true);
      setResults(EMPTY);
    } finally {
      setLoading(false);
    }
  }, []);

  function onChange(value: string) {
    setQuery(value);

    if (timerRef.current) clearTimeout(timerRef.current);
    const term = value.trim();

    if (term.length < MIN_QUERY_LENGTH) {
      abortRef.current?.abort();
      setResults(EMPTY);
      setLoading(false);
      setFailed(false);
      return;
    }

    setLoading(true);
    timerRef.current = setTimeout(() => void runSearch(term), DEBOUNCE_MS);
  }

  // Only cleanup — nothing here writes state during render.
  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      abortRef.current?.abort();
    },
    []
  );

  const term = query.trim();
  const showResults = term.length >= MIN_QUERY_LENGTH;
  const hasAny = results.users.length > 0 || results.posts.length > 0;
  const isEmpty = showResults && !loading && !failed && !hasAny;

  return (
    <div className="flex flex-col gap-6">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
        <input
          value={query}
          onChange={(e) => onChange(e.target.value)}
          autoFocus={autoFocus}
          type="search"
          enterKeyHint="search"
          aria-label="Search people and builds"
          placeholder="Search people, builds, or a car…"
          className={cn(
            "h-12 w-full rounded-full border border-border bg-surface pl-11 pr-11 text-sm text-foreground",
            "placeholder:text-muted transition-colors",
            "focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
            "[&::-webkit-search-cancel-button]:appearance-none"
          )}
        />
        {loading ? (
          <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-dim" />
        ) : query ? (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear search"
            className="absolute right-3.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-dim transition-colors hover:bg-white/5 hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {!showResults && (
        <p className="text-sm text-dim">
          Type at least {MIN_QUERY_LENGTH} characters to search by username, name, caption, or car.
        </p>
      )}

      {failed && <p className="text-sm text-destructive">Search is unavailable right now.</p>}

      {isEmpty && (
        <p className="text-sm text-muted">
          Nothing matches <span className="text-foreground">{term}</span>.
        </p>
      )}

      {/* Placeholder rows hold the same height as real ones, so results
          replacing them doesn't shift the page. */}
      {showResults && loading && !hasAny && (
        <ul className="flex animate-pulse flex-col divide-y divide-border border-y border-border" aria-hidden>
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="flex items-center gap-3 py-3">
              <div className="h-10 w-10 shrink-0 rounded-full bg-surface-elevated" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="h-3 w-32 rounded bg-surface-elevated" />
                <div className="h-2.5 w-20 rounded bg-surface-elevated" />
              </div>
            </li>
          ))}
        </ul>
      )}

      {results.users.length > 0 && (
        <section>
          <h2 className="label mb-3 text-dim">People</h2>
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {results.users.map((user) => (
              <li key={user.id}>
                <Link
                  href={`/u/${user.username}`}
                  className="flex items-center gap-3 py-3 transition-colors hover:bg-white/[0.03]"
                >
                  <Avatar src={user.avatarUrl} username={user.username} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <span className="truncate">@{user.username}</span>
                      {user.verified && <VerifiedBadge size="sm" />}
                      {user.role === "owner" && <OwnerTag />}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {user.fullName ? `${user.fullName} · ` : ""}
                      {user.followers} {user.followers === 1 ? "follower" : "followers"}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.posts.length > 0 && (
        <section>
          <h2 className="label mb-3 text-dim">Builds</h2>
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {results.posts.map((post) => (
              <li key={post.id}>
                <Link
                  href={`/post/${post.id}`}
                  className="flex items-center gap-3 py-3 transition-colors hover:bg-white/[0.03]"
                >
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface-elevated">
                    {post.imageUrl && (
                      <Image src={post.imageUrl} alt="" fill sizes="48px" className="object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-foreground">
                      {post.car ?? post.caption ?? "Untitled build"}
                    </p>
                    <p className="truncate text-xs text-muted">@{post.username}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
