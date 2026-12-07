import { NIGERIAN_STATES } from "./events";

// Where events happen: any Nigerian state, and an area within it. The areas
// are a list staff grow as events arrive (on the Areas page, or by typing a
// new one on an event), kept as one row per state. They only steer what staff
// pick; an event keeps the area text it was saved with.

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
