import {
  AGE_BANDS,
  CATEGORIES,
  categoryShortName,
  EVENT_GENRES,
  NIGERIAN_STATES,
  AREA_NAME_MAX,
  tidyAreaName,
  EVENT_TYPE_LABELS,
  EVENT_TYPES,
  firstParam,
  formatNaira,
  type AgeBand,
  type Category,
  type EventQuery,
  type EventSort,
  type EventType,
  type LocalDate,
} from "@bloom/core";
import { DEFAULT_VIEW, VIEWS, type View } from "./dates";
import { isLocalDate } from "@/site/lib/days";
import { withBase } from "@/events/lib/paths";
import type { SortChoice } from "@/site/components/SortSelect";
import { sortOptions } from "@/site/lib/sort";

// The What's on page keeps every choice in the URL, so results can be shared
// and the back button works. Filters are GET forms; in the browser they only
// change the URL and the page reworks the results itself (see navigate.ts).

export const PRICE_BANDS = [
  { id: "free", label: "Free", min: 0, max: 0 },
  { id: "under-5000", label: "Under ₦5,000", min: 1, max: 4_999 },
  { id: "5000-15000", label: "₦5,000 – ₦15,000", min: 5_000, max: 15_000 },
  { id: "over-15000", label: "Over ₦15,000", min: 15_001, max: undefined },
] as const;
type PriceBand = (typeof PRICE_BANDS)[number]["id"];

// The warm design's price slider: ₦0 to "₦60,000+" (the top means no limit).
export const PRICE_RANGE = { min: 0, max: 60_000, step: 2_500 } as const;

export const SORTS = sortOptions<EventSort>(["soonest", "price_asc", "price_desc"]);

export interface ListingParams {
  view: View;
  date?: LocalDate;
  text?: string;
  ageBands: AgeBand[];
  genres: string[];
  categories: Category[];
  states: string[];
  areas: string[];
  online: boolean;
  prices: PriceBand[];
  /** Naira, from the slider. Missing means no limit that way. */
  priceMin?: number;
  priceMax?: number;
  types: EventType[];
  sort: EventSort;
}

type SearchParams = Record<string, string | string[] | undefined>;

const all = (value: string | string[] | undefined) =>
  value === undefined ? [] : Array.isArray(value) ? value : [value];
const allowed = <T extends string>(values: string[], known: readonly T[]) =>
  [...new Set(values)].filter((v): v is T => (known as readonly string[]).includes(v));

const GENRES = EVENT_GENRES.flatMap((g) => g.genres as readonly string[]);
const STATES: readonly string[] = NIGERIAN_STATES;

// In the URL a category is its short name ("STEM", "Life Skills").
const categoryByShort = new Map<string, Category>(CATEGORIES.map((c) => [c.short, c.name]));

/** A whole number of naira on the slider, or undefined. */
function amount(value: string | undefined): number | undefined {
  if (!value || !/^\d{1,7}$/.test(value)) return undefined;
  return Math.min(Number(value), PRICE_RANGE.max);
}

export function parseParams(sp: SearchParams): ListingParams {
  const view = allowed([firstParam(sp.view) ?? ""], VIEWS)[0] ?? DEFAULT_VIEW;
  const date = firstParam(sp.date);
  const text = firstParam(sp.q)?.trim().slice(0, 100);
  // A ticked genre group means every genre in it.
  const groups = all(sp.group);
  const genres = [...all(sp.genre), ...EVENT_GENRES.filter((g) => groups.includes(g.group)).flatMap((g) => g.genres)];
  const priceMin = amount(firstParam(sp.min));
  const priceMax = amount(firstParam(sp.max));
  return {
    view,
    date: isLocalDate(date) ? date : undefined,
    text: text || undefined,
    ageBands: allowed(
      all(sp.age),
      AGE_BANDS.map((b) => b.id),
    ),
    genres: allowed(genres, GENRES),
    categories: [...new Set(all(sp.cat).flatMap((c) => categoryByShort.get(c) ?? []))],
    states: allowed(all(sp.state), STATES),
    // Any area name: staff add areas as events arrive (one no event uses matches nothing).
    areas: [...new Set(all(sp.area).map(tidyAreaName))].filter((a) => a && a.length <= AREA_NAME_MAX).slice(0, 20),
    online: firstParam(sp.online) === "1",
    prices: allowed(
      all(sp.price),
      PRICE_BANDS.map((b) => b.id),
    ),
    // The slider's ends are "no limit".
    priceMin: priceMin ? priceMin : undefined,
    priceMax: priceMax !== undefined && priceMax < PRICE_RANGE.max ? Math.max(priceMax, priceMin ?? 0) : undefined,
    types: allowed(all(sp.type), EVENT_TYPES),
    sort:
      allowed(
        [firstParam(sp.sort) ?? ""],
        SORTS.map((s) => s.id),
      )[0] ?? "soonest",
  };
}

export const hasFilters = (p: ListingParams) =>
  !!(
    p.text ||
    p.ageBands.length ||
    p.genres.length ||
    p.categories.length ||
    p.states.length ||
    p.areas.length ||
    p.online ||
    p.prices.length ||
    p.priceMin !== undefined ||
    p.priceMax !== undefined ||
    p.types.length
  );

/** Filters for the repository (dates are added by the caller). */
export function toQuery(p: ListingParams): Omit<EventQuery, "from" | "to"> {
  // Several price bands: the lowest minimum to the highest maximum. The
  // slider (the other design's control) narrows that further.
  const bands = PRICE_BANDS.filter((b) => p.prices.includes(b.id));
  const bandMin = bands.length ? Math.min(...bands.map((b) => b.min)) : undefined;
  const bandMax =
    bands.length && bands.every((b) => b.max !== undefined) ? Math.max(...bands.map((b) => b.max!)) : undefined;
  const priceMin = highest(bandMin, p.priceMin);
  const priceMax = lowest(bandMax, p.priceMax);
  return {
    text: p.text,
    ageBands: p.ageBands,
    genres: p.genres,
    categories: p.categories,
    states: p.states,
    areas: p.areas,
    online: p.online,
    types: p.types,
    priceMin,
    priceMax,
    sort: p.sort,
  };
}

const defined = (values: (number | undefined)[]) => values.filter((v): v is number => v !== undefined);
const highest = (...v: (number | undefined)[]) => (defined(v).length ? Math.max(...defined(v)) : undefined);
const lowest = (...v: (number | undefined)[]) => (defined(v).length ? Math.min(...defined(v)) : undefined);

/** The page URL for these params ("?…" or ""), leaving defaults out. */
export function toSearch(p: ListingParams): string {
  const q = new URLSearchParams();
  if (p.view !== DEFAULT_VIEW) q.set("view", p.view);
  if (p.date) q.set("date", p.date);
  if (p.text) q.set("q", p.text);
  for (const v of p.ageBands) q.append("age", v);
  for (const v of p.genres) q.append("genre", v);
  for (const v of p.categories) q.append("cat", categoryShortName(v));
  for (const v of p.states) q.append("state", v);
  for (const v of p.areas) q.append("area", v);
  if (p.online) q.set("online", "1");
  for (const v of p.prices) q.append("price", v);
  if (p.priceMin !== undefined) q.set("min", String(p.priceMin));
  if (p.priceMax !== undefined) q.set("max", String(p.priceMax));
  for (const v of p.types) q.append("type", v);
  if (p.sort !== "soonest") q.set("sort", p.sort);
  const s = q.toString();
  return s ? `?${s}` : "";
}

/** The listing URL with some choices changed. */
export const href = (p: ListingParams, patch: Partial<ListingParams> = {}) =>
  withBase(`/${toSearch({ ...p, ...patch })}`);

/** The choices in a URL's query string (the browser's own, on the page). */
export const paramsFrom = (search: URLSearchParams): ListingParams =>
  parseParams(Object.fromEntries([...new Set(search.keys())].map((key) => [key, search.getAll(key)])));

export const NO_FILTERS: Omit<ListingParams, "view" | "date" | "sort"> = {
  text: undefined,
  ageBands: [],
  genres: [],
  categories: [],
  states: [],
  areas: [],
  online: false,
  prices: [],
  priceMin: undefined,
  priceMax: undefined,
  types: [],
};

// One removable chip per active filter (the toolbar above the results).
export function activeChips(p: ListingParams, viewLabel?: string): { label: string; remove: string }[] {
  const chips: { label: string; remove: string }[] = [];
  if (p.text) chips.push({ label: `“${p.text}”`, remove: href(p, { text: undefined }) });
  const without = <K extends keyof ListingParams>(key: K, value: string) =>
    href(p, { [key]: (p[key] as string[]).filter((v) => v !== value) } as Partial<ListingParams>);
  for (const v of p.ageBands) chips.push({ label: `Age: ${v}`, remove: without("ageBands", v) });
  for (const v of p.genres) chips.push({ label: v, remove: without("genres", v) });
  for (const v of p.categories) chips.push({ label: categoryShortName(v), remove: without("categories", v) });
  for (const v of p.states) chips.push({ label: `State: ${v}`, remove: without("states", v) });
  for (const v of p.areas) chips.push({ label: `Area: ${v}`, remove: without("areas", v) });
  if (p.online) chips.push({ label: "Online", remove: href(p, { online: false }) });
  for (const v of p.prices)
    chips.push({ label: PRICE_BANDS.find((b) => b.id === v)!.label, remove: without("prices", v) });
  if (p.priceMin !== undefined || p.priceMax !== undefined)
    chips.push({ label: priceRangeLabel(p), remove: href(p, { priceMin: undefined, priceMax: undefined }) });
  for (const v of p.types) chips.push({ label: EVENT_TYPE_LABELS[v], remove: without("types", v) });
  // The date view is only a chip next to other filters (as drawn).
  if (viewLabel && chips.length)
    chips.unshift({ label: viewLabel, remove: href(p, { view: DEFAULT_VIEW, date: undefined }) });
  return chips;
}

/** "₦0 — ₦60,000+", as the slider shows it. */
export function priceRangeLabel(p: Pick<ListingParams, "priceMin" | "priceMax">): string {
  const max = p.priceMax === undefined ? `${formatNaira(PRICE_RANGE.max)}+` : formatNaira(p.priceMax);
  return `${formatNaira(p.priceMin ?? 0)} — ${max}`;
}

/** How many filters are ticked, for "Filters (n)": one per chip; the search and date view don't count. */
export const activeFilterCount = (p: ListingParams) => activeChips({ ...p, text: undefined }).length;

/** The bare URL's choices: what the static page is drawn for. */
export const DEFAULT_PARAMS: ListingParams = parseParams({});

/** The hidden fields a filter form sends so the choices it doesn't show are kept. */
export function keptFields(p: ListingParams, omit: (keyof ListingParams)[]): [string, string][] {
  const cleared = Object.fromEntries(omit.map((key) => [key, DEFAULT_PARAMS[key]]));
  return [...new URLSearchParams(toSearch({ ...p, ...cleared }))];
}

/** The sort above the results, keeping every other choice. */
export const sortChoice = (p: ListingParams): SortChoice => ({
  options: SORTS,
  value: p.sort,
  state: toSearch(p),
  keep: keptFields(p, ["sort"]),
});
