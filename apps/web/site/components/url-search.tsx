"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useSyncExternalStore } from "react";
import { platformToday, type LocalDate } from "@bloom/core";
import { periodOfPath, periodSearch } from "@/events/lib/periods";

// The What's on pages are built once per design and served as static files, so
// the server never sees the query string. These hooks read it in the browser:
// the static HTML is drawn for the bare URL ("" here), and right after
// hydration the components update to the real one in place (no remount).

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** Calls back whenever the address changes, for useSyncExternalStore. */
export function subscribeToUrl(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

/**
 * The page's query string ("?…" or ""); `built` while prerendering and
 * hydrating. /events/today and the like count as the view they stand for.
 */
export function useUrlSearch(built = ""): string {
  return useSyncExternalStore(subscribeToUrl, currentSearch, () => built);
}

function currentSearch(): string {
  const period = periodOfPath(window.location.pathname);
  return period ? periodSearch(period) : window.location.search;
}

/** Lagos today in the browser; `built` (the day the page was built) until hydrated. */
export function useToday(built: LocalDate): LocalDate {
  return useSyncExternalStore(noSubscribe, platformToday, () => built);
}
const noSubscribe = () => () => {};

/**
 * Tells the hooks above when Next.js changes the URL (links, history.pushState,
 * forms). Placed once per page. useSearchParams can't run while a static page
 * is prerendered, so it sits alone in a Suspense boundary that renders nothing.
 */
export function UrlSearchSync() {
  return (
    <Suspense fallback={null}>
      <Sync />
    </Suspense>
  );
}

function Sync() {
  const search = useSearchParams().toString();
  const path = usePathname();
  useEffect(notify, [search, path]);
  return null;
}

/**
 * The day an event page is about: ?date= when it is one of the event's dates,
 * else its next date from today.
 */
export function useChosenDate(dates: LocalDate[], built: LocalDate): LocalDate {
  const today = useToday(built);
  const asked = new URLSearchParams(useUrlSearch()).get("date");
  const left = dates.filter((d) => d >= today);
  const shown = left.length ? left : dates;
  return asked && shown.includes(asked) ? asked : shown[0]!;
}
