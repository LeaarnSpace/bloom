import { resolveDesignId, type SeasonRule } from "@bloom/design-kit";

// What's on, activities, listings and providers come in the clean and warm
// designs. Each page is built once per design, under an internal /<design>/…
// path; the proxy picks one per request from the main site's design cookie
// (see proxy.ts).
export const DESIGNS = ["clean", "warm"] as const;
export type Design = (typeof DESIGNS)[number];

export const isDesign = (value: string): value is Design => (DESIGNS as readonly string[]).includes(value);

// The main site's fallback and seasons (packages/designs/src/registry.ts),
// copied because the proxy can't load the registry without bundling every
// design's code. design.test.ts fails when the registry changes.
export const DEFAULT_DESIGN: Design = "clean";
export const SEASONS: SeasonRule[] = [];

/** The visitor's design from their design cookie: their choice, else the season, else clean. */
export function designFromCookie(cookie: string | undefined): Design {
  const id = resolveDesignId({
    cookie,
    seasons: SEASONS,
    available: [...DESIGNS],
    fallback: DEFAULT_DESIGN,
  });
  return isDesign(id) ? id : DEFAULT_DESIGN;
}
