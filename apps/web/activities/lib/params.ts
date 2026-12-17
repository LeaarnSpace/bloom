import {
  AGE_BANDS,
  formatNaira,
  isAgeBand,
  LISTING_FORMAT_LABELS,
  LISTING_FORMATS,
  SEASONS,
  WEEKDAY_SHORT_LABELS,
  WEEKDAYS,
  type AgeBand,
  type CategorySlug,
  type ListingFormat,
  type Weekday,
} from "@bloom/core";
import { routes } from "@bloom/design-kit";
import { categoryOfPath } from "./paths";
import type { SortChoice } from "@/site/components/SortSelect";
import { sortOptions } from "@/site/lib/sort";

// Every choice on the activities page is in its address, so results can be
// shared and the back button works: the category is the path, the rest the
// query. Changing one only changes the address; the page reworks the results
// in the browser (components/useActivities.ts).

export const SORTS = sortOptions(["soonest", "price_asc", "price_desc", "newest"]);
export type ActivitySort = (typeof SORTS)[number]["id"];

/** The warm design's price slider; its top means no limit. */
export const PRICE_RANGE = { min: 0, max: 150_000, step: 5_000 } as const;
/** The clean design's price choices (the same `max` in the address). */
export const PRICE_LIMITS = [10_000, 25_000, 50_000, 100_000] as const;

export interface ActivityParams {
  category?: CategorySlug;
  text?: string;
  ageBands: AgeBand[];
  areas: string[];
  formats: ListingFormat[];
  seasons: string[];
  days: Weekday[];
  /** Naira: this much or less. */
  priceMax?: number;
  sort: ActivitySort;
}

export const DEFAULT_PARAMS: ActivityParams = {
  ageBands: [],
  areas: [],
  formats: [],
  seasons: [],
  days: [],
  sort: "soonest",
};

const known = <T extends string>(values: string[], list: readonly T[]) => list.filter((v) => values.includes(v));

/** The choices in an address: "/activities/stem?age=7-9". */
export function paramsFrom(path: string, search: string): ActivityParams {
  const q = new URLSearchParams(search);
  // An empty select sends "", which means no choice.
  const all = (name: string) => q.getAll(name).filter(Boolean);
  const max = Number(q.get("max"));
  return {
    category: categoryOfPath(path),
    text: q.get("q")?.trim().slice(0, 100) || undefined,
    ageBands: all("age").filter(isAgeBand),
    areas: [...new Set(all("area"))],
    formats: known(all("format"), LISTING_FORMATS),
    seasons: known(all("season"), SEASONS),
    days: known(all("day"), WEEKDAYS),
    priceMax: Number.isFinite(max) && max > 0 ? max : undefined,
    sort: SORTS.find((s) => s.id === q.get("sort"))?.id ?? "soonest",
  };
}

/** The query for some choices, as [name, value] fields (a form's hidden inputs too). */
export function fields(p: ActivityParams): [string, string][] {
  return [
    ...(p.text ? [["q", p.text]] : []),
    ...p.ageBands.map((v) => ["age", v]),
    ...p.areas.map((v) => ["area", v]),
    ...p.formats.map((v) => ["format", v]),
    ...p.seasons.map((v) => ["season", v]),
    ...p.days.map((v) => ["day", v]),
    ...(p.priceMax ? [["max", String(p.priceMax)]] : []),
    ...(p.sort !== "soonest" ? [["sort", p.sort]] : []),
  ] as [string, string][];
}

/** The hidden fields a form sends so the choices it doesn't show are kept. `omit`: its own fields' names. */
export const keptFields = (p: ActivityParams, omit: string[]) => fields(p).filter(([name]) => !omit.includes(name));

/** The sort above the results, keeping every other choice. */
export const sortChoice = (p: ActivityParams): SortChoice => ({
  options: SORTS,
  value: p.sort,
  state: href(p),
  keep: keptFields(p, ["sort"]),
  action: routes.activities(p.category),
});

/** The address for some choices, with changes: href(params, { category: "stem" }). */
export function href(p: ActivityParams, changes: Partial<ActivityParams> = {}): string {
  const next = { ...p, ...changes };
  const query = new URLSearchParams(fields(next)).toString();
  return `${routes.activities(next.category)}${query ? `?${query}` : ""}`;
}

/** Everything but the category, search and sort. */
const FILTERS = { ageBands: [], areas: [], formats: [], seasons: [], days: [], priceMax: undefined };
export const clearFiltersHref = (p: ActivityParams) => href(p, FILTERS);
/** Nothing chosen at all, keeping the category. */
export const clearAllHref = (p: ActivityParams) => href(p, { ...FILTERS, text: undefined });

interface FilterChip {
  label: string;
  /** The address without it. */
  remove: string;
}

/** The filters in use, each with a link that takes it off. */
/** Every choice in use as a removable chip: the search (“swimming”) first, then the filters. */
export const activeChips = (p: ActivityParams): FilterChip[] => [
  ...(p.text ? [{ label: `“${p.text}”`, remove: href(p, { text: undefined }) }] : []),
  ...filterChips(p),
];

/** How many filters are ticked, for the filter button; the search doesn't count. */
export const activeFilterCount = (p: ActivityParams) => filterChips(p).length;

export function filterChips(p: ActivityParams): FilterChip[] {
  const without = <K extends "ageBands" | "areas" | "formats" | "seasons" | "days">(
    key: K,
    label: (v: ActivityParams[K][number]) => string,
  ) =>
    (p[key] as ActivityParams[K][number][]).map((v) => ({
      label: label(v),
      remove: href(p, { [key]: (p[key] as string[]).filter((x) => x !== v) }),
    }));
  return [
    ...without("ageBands", ageLabel),
    ...without("areas", (v) => v),
    ...without("formats", (v) => LISTING_FORMAT_LABELS[v]),
    ...without("seasons", (v) => v),
    ...without("days", (v) => WEEKDAY_SHORT_LABELS[v]),
    ...(p.priceMax ? [{ label: upToLabel(p.priceMax), remove: href(p, { priceMax: undefined }) }] : []),
  ];
}

/** "Up to ₦50,000": the price filter, chosen. */
export const upToLabel = (naira: number) => `Up to ${formatNaira(naira)}`;

export function ageLabel(id: AgeBand): string {
  const band = AGE_BANDS.find((b) => b.id === id)!;
  return `${band.min}–${band.max} years`;
}
