import type { GeoPoint } from "./domain";
import { NIGERIAN_STATES } from "./events";

// Where events, providers and listings are: a Nigerian state, and an area
// within it. The areas are a list staff keep on the back office's Areas page
// (or grow by typing a new one on an event), one row per state. Providers and
// listings choose from it; an event or listing keeps the area text it was
// saved with, so removing an area never changes what's already saved.

export interface Location {
  id: string;
  state: string;
  /** A–Z. */
  areas: string[];
}

export interface Locations {
  /** States with a row, in NIGERIAN_STATES order. */
  all(): Promise<Location[]>;
  /** Gives the state a row (no areas) if it has none. */
  addState(state: string): Promise<Location>;
  /**
   * Adds the area to the state's list (giving the state a row if needed).
   * A name already there in other capitals isn't added again; either way the
   * saved spelling comes back.
   */
  addArea(state: string, area: string): Promise<string>;
  /** False if the state has no such area. */
  renameArea(state: string, from: string, to: string): Promise<boolean>;
  removeArea(state: string, area: string): Promise<void>;
}

export const AREA_NAME_MAX = 60;

/** The state's row when `area` is one of its areas (any capitals), for checking a choice. */
export function locationOfArea(all: readonly Location[], state: string, area: string): Location | undefined {
  const location = all.find((l) => l.state === state);
  return location && findArea(location.areas, area) ? location : undefined;
}

/** A chosen state and area in their saved spellings, or null when the area isn't one of that state's. */
export function parseStateArea(
  all: readonly Location[],
  state: string,
  area: string,
): { state: string; area: string } | null {
  const location = locationOfArea(all, state, area);
  return location ? { state: location.state, area: findArea(location.areas, area)! } : null;
}

// Rough middles of the states, where a listing is placed on a map until it
// has its own point. Elsewhere, the middle of Nigeria.
const STATE_CENTRES: Record<string, GeoPoint> = {
  Lagos: { lat: 6.5244, lng: 3.3792 },
  Abuja: { lat: 9.0765, lng: 7.3986 },
  Rivers: { lat: 4.8156, lng: 7.0498 },
  Oyo: { lat: 7.3775, lng: 3.947 },
  Kano: { lat: 12.0022, lng: 8.592 },
  Enugu: { lat: 6.4584, lng: 7.5464 },
  Edo: { lat: 6.335, lng: 5.6037 },
};
export const stateCentre = (state: string): GeoPoint => STATE_CENTRES[state] ?? { lat: 9.082, lng: 8.6753 };

export const isNigerianState = (value: string): boolean => (NIGERIAN_STATES as readonly string[]).includes(value);

/** Trims and collapses the spaces: "  victoria   island " → "victoria island". */
export const tidyAreaName = (name: string): string => name.trim().replace(/\s+/g, " ");

/** The saved spelling of `name` in `areas`, ignoring capitals and spacing. */
export function findArea(areas: readonly string[], name: string): string | undefined {
  const wanted = tidyAreaName(name).toLowerCase();
  return areas.find((a) => a.toLowerCase() === wanted);
}

/** Why `name` can't be an area, or undefined when it can. */
export function areaNameProblem(name: string): string | undefined {
  const tidy = tidyAreaName(name);
  if (!tidy) return "Enter the area’s name.";
  if (tidy.length > AREA_NAME_MAX) return `Keep the area under ${AREA_NAME_MAX} characters.`;
  return undefined;
}

export const sortAreas = (areas: readonly string[]): string[] =>
  [...areas].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));

/** States in the usual order (Lagos and Abuja first, then the big cities, then A–Z). */
export const byStateOrder = (a: string, b: string): number =>
  (NIGERIAN_STATES.indexOf(a as never) + 1 || 999) - (NIGERIAN_STATES.indexOf(b as never) + 1 || 999) ||
  a.localeCompare(b);

/** A list with `area` added (unless it's there in other capitals), A–Z, and the spelling kept. */
export function withArea(areas: readonly string[], area: string): { areas: string[]; saved: string } {
  const existing = findArea(areas, area);
  if (existing) return { areas: [...areas], saved: existing };
  const saved = tidyAreaName(area);
  return { areas: sortAreas([...areas, saved]), saved };
}

/**
 * Whether a provider or listing is in this area of this state (any capitals).
 * They keep the state in `city`. Used when an area is renamed.
 */
export const isInArea = (record: { city: string; area?: string }, state: string, area: string): boolean =>
  record.city === state && record.area?.toLowerCase() === area.toLowerCase();
