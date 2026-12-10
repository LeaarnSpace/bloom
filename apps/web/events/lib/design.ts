import { resolveDesignId, type SeasonRule } from "@bloom/design-kit";

// What's on comes in the clean and warm designs. Each is built once as static
// pages under an internal /<design>/events path; the proxy picks one per
// request from the main site's design cookie (see proxy.ts).
export const EVENTS_DESIGNS = ["clean", "warm"] as const;
export type EventsDesign = (typeof EVENTS_DESIGNS)[number];

export const isEventsDesign = (value: string): value is EventsDesign =>
  (EVENTS_DESIGNS as readonly string[]).includes(value);

// The main site's fallback and seasons (packages/designs/src/registry.ts),
// copied because the proxy can't load the registry without bundling every
// design's code. design.test.ts fails when the registry changes.
export const EVENTS_DEFAULT_DESIGN: EventsDesign = "clean";
export const EVENTS_SEASONS: SeasonRule[] = [];

/** The visitor's design from their design cookie: their choice, else the season, else clean. */
export function designFromCookie(cookie: string | undefined): EventsDesign {
  const id = resolveDesignId({
    cookie,
    seasons: EVENTS_SEASONS,
    available: [...EVENTS_DESIGNS],
    fallback: EVENTS_DEFAULT_DESIGN,
  });
  return isEventsDesign(id) ? id : EVENTS_DEFAULT_DESIGN;
}
