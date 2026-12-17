import { categoryBySlug, type CategorySlug, type LocalDate } from "@bloom/core";
import type { ActivityCard } from "./card";
import { href, type ActivityParams } from "./params";

// Works the activities page out from the catalogue: on the server for the
// first view, in the browser for every other one.

export interface ActivityListing {
  /** The Lagos day it was worked out for. */
  today: LocalDate;
  items: ActivityCard[];
  total: number;
  /** Categories with activities, whatever the other choices. */
  open: CategorySlug[];
  /** Areas with activities, for the filter. */
  areas: string[];
  /** With nothing found: others in the category (else any), to look at instead. */
  related: ActivityCard[];
  /** With nothing found: choices to ease, each of which does find something. */
  suggestions: Suggestion[];
}

export interface Suggestion {
  title: string;
  note: string;
  href: string;
}

/** Cards shown at first, and added each time. */
export const STEP = 12;
const RELATED = 3;
const SUGGESTIONS = 3;

type Test = (a: ActivityCard) => boolean;

function tests(p: ActivityParams): Test[] {
  const list: Test[] = [];
  const some = <T>(chosen: T[], has: (a: ActivityCard, v: T) => boolean) => {
    if (chosen.length) list.push((a) => chosen.some((v) => has(a, v)));
  };
  if (p.category) list.push((a) => a.categories.includes(p.category!));
  if (p.text) {
    const words = p.text.toLowerCase().split(/\s+/);
    list.push((a) => {
      const names = a.categories.map((c) => categoryBySlug(c)?.name);
      const text = [a.title, a.eyebrow, ...names, ...a.tags, a.provider.name, a.place, a.city].join(" ").toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }
  some(p.ageBands, (a, v) => a.ageBands.includes(v));
  some(p.areas, (a, v) => a.format !== "online" && a.area === v);
  some(p.formats, (a, v) => a.format === v);
  some(p.seasons, (a, v) => a.season === v);
  some(p.days, (a, v) => a.days.includes(v));
  if (p.priceMax) list.push((a) => a.price !== undefined && a.price <= p.priceMax!);
  return list;
}

// Activities without a date or price go last.
const LAST = Number.MAX_SAFE_INTEGER;
const COMPARE: Record<ActivityParams["sort"], (a: ActivityCard, b: ActivityCard) => number> = {
  soonest: (a, b) => (a.next ?? "9999").localeCompare(b.next ?? "9999"),
  price_asc: (a, b) => (a.price ?? LAST) - (b.price ?? LAST),
  price_desc: (a, b) => (b.price ?? -1) - (a.price ?? -1),
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
};

function suggest(all: ActivityCard[], p: ActivityParams): Suggestion[] {
  const ideas: [string, string, Partial<ActivityParams> | false][] = [
    ["Widen the area", "See activities in every area we cover.", p.areas.length > 0 && { areas: [] }],
    [
      "Try online or at-home",
      "Some providers teach over video or visit your home.",
      { areas: [], formats: ["online", "home"] },
    ],
    [
      "Relax the age band",
      "See programmes for other ages and ask the provider about fit.",
      p.ageBands.length > 0 && { ageBands: [] },
    ],
    ["Raise the price limit", "See activities at any price.", p.priceMax !== undefined && { priceMax: undefined }],
    [
      "Open up the dates",
      "See activities on any day, in any season.",
      p.days.length + p.seasons.length > 0 && { days: [], seasons: [] },
    ],
    ["Search without the word", "Keep your filters and see everything that fits.", !!p.text && { text: undefined }],
    ["Look in every category", "Your choices may fit something different.", !!p.category && { category: undefined }],
  ];
  return ideas
    .flatMap(([title, note, change]) => {
      if (!change) return [];
      const pass = tests({ ...p, ...change });
      return all.some((a) => pass.every((t) => t(a))) ? [{ title, note, href: href(p, change) }] : [];
    })
    .slice(0, SUGGESTIONS);
}

export function buildListing(all: ActivityCard[], p: ActivityParams, today: LocalDate): ActivityListing {
  const pass = tests(p);
  const items = all
    .filter((a) => pass.every((t) => t(a)))
    .sort((a, b) => COMPARE[p.sort](a, b) || a.title.localeCompare(b.title));
  const near = all.filter((a) => !!p.category && a.categories.includes(p.category));
  return {
    today,
    items,
    total: items.length,
    open: [...new Set(all.flatMap((a) => a.categories))],
    areas: [...new Set(all.flatMap((a) => (a.format !== "online" && a.area ? [a.area] : [])))].sort(),
    related: items.length ? [] : (near.length ? near : all).slice(0, RELATED),
    suggestions: items.length ? [] : suggest(all, p),
  };
}
