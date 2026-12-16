"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { LocalDate } from "@bloom/core";
import type { CardEvent } from "@/events/lib/card-event";
import { buildListing, firstOccurrences, type Listing, type ListingLayout } from "@/events/lib/listing";
import { paramsFrom, toSearch } from "@/events/lib/params";
import { catalogueUrl } from "@/events/lib/paths";
import { useToday, useUrlSearch } from "./url-search";

/** What the static page is built with: its own listing, first results only. */
export interface ListingSeed {
  /** The Lagos day the page was built on. */
  today: LocalDate;
  /** The choices it's for: "" on /events, "?view=week" on /events/this-week. */
  search: string;
  listing: Listing;
}

/**
 * The listing for the URL as it is now. The page's own URL shows the server's
 * first view (`seed`); any other view, a new day, or scrolling past the first results
 * loads the upcoming events once (a cached file) and works every view out in
 * the browser. While they load, the results shown stay as they were.
 */
export function useListing(seed: ListingSeed, layout: ListingLayout) {
  const search = useUrlSearch(seed.search);
  const params = useMemo(() => paramsFrom(new URLSearchParams(search)), [search]);
  const today = useToday(seed.today);
  const state = toSearch(params);
  const [count, more] = useReveal(layout.step, state);
  const seedFits = state === seed.search && today === seed.today;
  const events = useCatalogue(today, !seedFits || count > layout.step);

  const fresh = useMemo(
    () => (events ? buildListing(events, params, layout, today) : undefined),
    [events, params, layout, today],
  );
  const last = useRef(seed.listing);
  const listing = fresh ?? (seedFits ? seed.listing : last.current);
  useEffect(() => {
    last.current = listing;
  });

  const groups = useMemo(() => firstOccurrences(listing.groups, count), [listing.groups, count]);
  const shown = Math.min(count, listing.total);
  // Without the events, only the seed's first results can be shown: ask for
  // one more batch (which loads them), then wait.
  const loaded = fresh ? listing.total : listing.groups.reduce((n, g) => n + g.occurrences.length, 0);
  return {
    params,
    listing,
    /** The results shown so far (more come as the visitor scrolls). */
    groups,
    shown,
    /** Show the next few; undefined once everything is shown (or while loading). */
    more: shown < listing.total && count <= loaded ? more : undefined,
    /** The results are being worked out for new choices. */
    busy: !fresh && !seedFits,
  };
}

// How many results are shown: `step` at first, then `step` more each time.
// Starts again whenever the choices (`key`) change.
function useReveal(step: number, key: string): [number, () => void] {
  const [state, setState] = useState({ key, count: step });
  const count = state.key === key ? state.count : step;
  return [count, () => setState({ key, count: count + step })];
}

// The upcoming events, fetched once per page load and only when needed. A
// press on any listing control (marked data-listing) starts the fetch early.
let catalogue: Promise<CardEvent[]> | undefined;

export function loadCatalogue(today: LocalDate): Promise<CardEvent[]> {
  catalogue ??= fetch(catalogueUrl(today))
    .then((response) => {
      if (!response.ok) throw new Error(`Loading events failed: ${response.status}`);
      return response.json() as Promise<CardEvent[]>;
    })
    .catch((error: unknown) => {
      catalogue = undefined;
      throw error;
    });
  return catalogue;
}

function useCatalogue(today: LocalDate, needed: boolean): CardEvent[] | undefined {
  const [events, setEvents] = useState<CardEvent[]>();

  useEffect(() => {
    if (events) return;
    const early = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("[data-listing]")) loadCatalogue(today).catch(() => {});
    };
    document.addEventListener("pointerdown", early, true);
    document.addEventListener("focusin", early, true);
    return () => {
      document.removeEventListener("pointerdown", early, true);
      document.removeEventListener("focusin", early, true);
    };
  }, [events, today]);

  useEffect(() => {
    if (!needed || events) return;
    let live = true;
    loadCatalogue(today).then(
      (loaded) => live && setEvents(loaded),
      (error: unknown) => console.error(error),
    );
    return () => {
      live = false;
    };
  }, [needed, events, today]);

  return events;
}
