"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import type { BloomEvent, LocalDate } from "@bloom/core";
import { buildListing, firstOccurrences, type ListingLayout } from "@/events/lib/listing";
import { paramsFrom, toSearch } from "@/events/lib/params";

/**
 * The listing for the URL as it is now, worked out from the upcoming events.
 * Reworked on every date or filter change, in the browser.
 */
export function useListing(events: BloomEvent[], today: LocalDate, layout: ListingLayout) {
  const search = useSearchParams();
  const params = useMemo(() => paramsFrom(search), [search]);
  const state = toSearch(params);
  const listing = useMemo(() => buildListing(events, params, layout, today), [events, params, layout, today]);
  const [count, more] = useReveal(layout.step, state);
  const groups = useMemo(() => firstOccurrences(listing.groups, count), [listing.groups, count]);
  const shown = Math.min(count, listing.total);
  return {
    params,
    listing,
    /** The results shown so far (more come as the visitor scrolls). */
    groups,
    shown,
    /** Show the next few; undefined once everything is shown. */
    more: shown < listing.total ? more : undefined,
  };
}

// How many results are shown: `step` at first, then `step` more each time.
// Starts again whenever the choices (`key`) change.
function useReveal(step: number, key: string): [number, () => void] {
  const [state, setState] = useState({ key, count: step });
  const count = state.key === key ? state.count : step;
  return [count, () => setState({ key, count: count + step })];
}
