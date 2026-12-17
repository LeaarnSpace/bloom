"use client";

import { useEffect, useRef, useState } from "react";
import type { LocalDate } from "@bloom/core";

// What's on and the activities pages work the same way: the page's own address
// shows the server's first results (the seed); any other choice, a new day, or
// asking for more loads everything once (a cached file) and works the results
// out in the browser. These are the parts they share.

/** Everything a listing page can show, fetched at most once per page load. */
export interface Catalogue<T> {
  load(today: LocalDate): Promise<T[]>;
}

/** `what` names it in errors ("events"); `url` is the cached file for a day. */
export function createCatalogue<T>(what: string, url: (today: LocalDate) => string): Catalogue<T> {
  let pending: Promise<T[]> | undefined;
  return {
    load(today) {
      pending ??= fetch(url(today))
        .then((response) => {
          if (!response.ok) throw new Error(`Loading ${what} failed: ${response.status}`);
          return response.json() as Promise<T[]>;
        })
        .catch((error: unknown) => {
          pending = undefined;
          throw error;
        });
      return pending;
    },
  };
}

/**
 * The catalogue, once `needed` (undefined until then and while it loads). A
 * press on any listing control (marked data-listing) starts the fetch early.
 */
export function useCatalogue<T>(catalogue: Catalogue<T>, today: LocalDate, needed: boolean): T[] | undefined {
  const [all, setAll] = useState<T[]>();

  useEffect(() => {
    if (all) return;
    const early = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("[data-listing]")) catalogue.load(today).catch(() => {});
    };
    document.addEventListener("pointerdown", early, true);
    document.addEventListener("focusin", early, true);
    return () => {
      document.removeEventListener("pointerdown", early, true);
      document.removeEventListener("focusin", early, true);
    };
  }, [catalogue, all, today]);

  useEffect(() => {
    if (!needed || all) return;
    let live = true;
    catalogue.load(today).then(
      (loaded) => live && setAll(loaded),
      (error: unknown) => console.error(error),
    );
    return () => {
      live = false;
    };
  }, [catalogue, needed, all, today]);

  return all;
}

/**
 * How many results are shown: `step` at first, then `step` more each time.
 * Starts again whenever the choices (`key`) change.
 */
export function useReveal(step: number, key: string): [number, () => void] {
  const [state, setState] = useState({ key, count: step });
  const count = state.key === key ? state.count : step;
  return [count, () => setState({ key, count: count + step })];
}

/**
 * The results to show: the fresh ones once worked out, else the seed when it
 * fits the choices, else whatever was shown last (so nothing jumps while the
 * catalogue loads).
 */
export function useShown<T>(fresh: T | undefined, seed: T, seedFits: boolean): T {
  const last = useRef(seed);
  const shown = fresh ?? (seedFits ? seed : last.current);
  useEffect(() => {
    last.current = shown;
  });
  return shown;
}
