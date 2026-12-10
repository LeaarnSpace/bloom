import { EVENT_GENRES, type LocalDate } from "@bloom/core";
import type { CardEvent, CardOccurrence } from "./card-event";
import { buildListing, firstOccurrences, type ListingLayout } from "./listing";
import { DEFAULT_PARAMS, type ListingParams } from "./params";

// What the phone search panel suggests (Figma 1948:33462 and 1948:33531).
// Every count and match is what the listing would show for that choice, so a
// suggestion never promises more than the page it opens.

/** "Popular searches": words parents look for most. */
export const POPULAR_SEARCHES = ["Swimming", "Football", "Music", "Art", "Coding", "Dance"];

/** How many of each kind of suggestion are shown. */
const SHOWN = { areas: 6, topics: 3, events: 3 };

// Only the totals and first results are read, so no spotlight is needed.
const LAYOUT: ListingLayout = { spotlight: 0, step: SHOWN.events };

const listingFor = (events: CardEvent[], today: LocalDate, patch: Partial<ListingParams>) =>
  buildListing(events, { ...DEFAULT_PARAMS, ...patch }, LAYOUT, today);

/** "Browse by area": the areas with the most upcoming events. */
export function busiestAreas(events: CardEvent[]): string[] {
  const count = new Map<string, number>();
  for (const e of events) if (!e.online && e.area) count.set(e.area, (count.get(e.area) ?? 0) + 1);
  return [...count]
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
    .slice(0, SHOWN.areas)
    .map(([area]) => area);
}

export interface TopicMatch {
  genre: string;
  /** Events the listing shows for it. */
  count: number;
}

/** "Topics": genres whose name contains the text and that have events. */
export function topicMatches(events: CardEvent[], text: string, today: LocalDate): TopicMatch[] {
  const q = text.trim().toLowerCase();
  if (!q) return [];
  const matches: TopicMatch[] = [];
  for (const genre of EVENT_GENRES.flatMap((g) => g.genres)) {
    if (!genre.toLowerCase().includes(q)) continue;
    const count = listingFor(events, today, { genres: [genre] }).total;
    if (count > 0) matches.push({ genre, count });
    if (matches.length === SHOWN.topics) break;
  }
  return matches;
}

/** "Events": the first results a search for the text would show. */
export function eventMatches(events: CardEvent[], text: string, today: LocalDate): CardOccurrence[] {
  const q = text.trim();
  if (!q) return [];
  const { groups } = listingFor(events, today, { text: q });
  return firstOccurrences(groups, SHOWN.events).flatMap((g) => g.occurrences);
}

// "Recent searches", kept in this browser only.
const RECENT_KEY = "bloom-recent-searches";
const RECENT_KEPT = 5;

export function recentSearches(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((s): s is string => typeof s === "string").slice(0, RECENT_KEPT) : [];
  } catch {
    return [];
  }
}

/** Puts a search first in the list (once) and returns the new list. */
export function rememberSearch(text: string): string[] {
  const q = text.trim();
  const list = q ? [q, ...recentSearches().filter((s) => s.toLowerCase() !== q.toLowerCase())] : recentSearches();
  saveRecent(list.slice(0, RECENT_KEPT));
  return list.slice(0, RECENT_KEPT);
}

export function clearRecentSearches(): void {
  saveRecent([]);
}

function saveRecent(list: string[]) {
  try {
    if (list.length) localStorage.setItem(RECENT_KEY, JSON.stringify(list));
    else localStorage.removeItem(RECENT_KEY);
  } catch {
    // Storage blocked (private window): the list just isn't kept.
  }
}
