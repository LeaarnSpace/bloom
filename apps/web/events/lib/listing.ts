import {
  addDays,
  daysWithEvents,
  EVENT_STATES,
  localDate,
  PLATFORM_TIME_ZONE,
  searchEvents,
  type BloomEvent,
  type EventOccurrence,
  type LocalDate,
} from "@bloom/core";
import { endOfMonth, groupOccurrences, planView, rangeLabel, type DateGroup, type ViewPlan } from "./dates";
import { hasFilters, href, NO_FILTERS, toQuery, type ListingParams } from "./params";

// Everything the What's on page shows, worked out from the upcoming events
// (loaded once, see catalogue.ts). Pure, so the page can rework it in the
// browser on every click without asking the server.

const WEEKEND = [6, 7];

// How a design lays the results out.
export interface ListingLayout {
  /** Spotlight events above the results. */
  spotlight: number;
  /** Occurrences shown at first, and added each time the visitor nears the end. */
  step: number;
}

export interface Suggestion {
  label: string;
  href: string;
}

export interface Listing {
  today: LocalDate;
  plan: ViewPlan;
  /** "Sat 7 – Fri 13 Nov". */
  rangeText: string;
  total: number;
  spotlight: EventOccurrence[];
  groups: ResultGroup[];
  /** Days from today to the end of next month that have something on. */
  eventDays: LocalDate[];
  /** Only when nothing matched. */
  empty?: { suggestions: Suggestion[]; popular: EventOccurrence[] };
}

export interface ResultGroup {
  group: DateGroup;
  occurrences: EventOccurrence[];
}

export const lagosToday = () => localDate(new Date(), PLATFORM_TIME_ZONE);

export function buildListing(events: BloomEvent[], p: ListingParams, layout: ListingLayout, today: LocalDate): Listing {
  const plan = planView(p.view, today, p.date);
  const query = { ...toQuery(p), from: plan.from, to: plan.to, weekdays: plan.weekendsOnly ? WEEKEND : undefined };
  const result = searchEvents(events, query);
  const spotlight = searchEvents(events, { ...query, tier: "spotlight", sort: "soonest" });
  const calendarEnd = endOfMonth(addDays(endOfMonth(today), 1));

  const listing: Listing = {
    today,
    plan,
    rangeText: rangeLabel(plan.from, plan.to),
    total: result.total,
    spotlight: firstOfEach(spotlight.occurrences).slice(0, layout.spotlight),
    groups: groupOccurrences(plan, result.occurrences),
    eventDays: daysWithEvents(events, { from: today, to: calendarEnd }),
  };
  if (result.total === 0 && hasFilters(p)) listing.empty = emptyHelp(events, p, plan, today);
  return listing;
}

/** The first `count` occurrences, still under their headings. */
export function firstOccurrences(groups: ResultGroup[], count: number): ResultGroup[] {
  const shown: ResultGroup[] = [];
  let left = count;
  for (const { group, occurrences } of groups) {
    if (left <= 0) break;
    shown.push({ group, occurrences: occurrences.slice(0, left) });
    left -= occurrences.length;
  }
  return shown;
}

// A weekly event shows once in the spotlight, on its next date.
function firstOfEach(occurrences: EventOccurrence[]) {
  const seen = new Set<string>();
  return occurrences.filter((o) => !seen.has(o.event.id) && seen.add(o.event.id));
}

// Ways out of an empty result, each with how many events it would show.
function emptyHelp(events: BloomEvent[], p: ListingParams, plan: ViewPlan, today: LocalDate) {
  const weekdays = plan.weekendsOnly ? WEEKEND : undefined;
  const count = (params: ListingParams, from: LocalDate, to: LocalDate, days = weekdays) =>
    searchEvents(events, { ...toQuery(params), from, to, weekdays: days, limit: 0 }).total;

  const state = stateOf(p);
  const wholeState: ListingParams = { ...p, areas: [], states: [state], online: false };
  const online: ListingParams = { ...p, areas: [], states: [], online: true };
  const month = planView("month", today);

  const inState = count(wholeState, plan.from, plan.to);
  const thisMonth = count(p, month.from, month.to, undefined);
  const popular = searchEvents(events, { from: plan.from, to: plan.to, weekdays, states: [state], limit: 3 });

  const suggestions: Suggestion[] = [];
  if (p.areas.length && inState)
    suggestions.push({ label: `All of ${state} · ${plural(inState)}`, href: href(wholeState) });
  if (!p.online) suggestions.push({ label: "Online events", href: href(online) });
  if (p.view !== "month" && thisMonth)
    suggestions.push({ label: `This month · ${plural(thisMonth)}`, href: href(p, { view: "month", date: undefined }) });
  return { suggestions, popular: popular.occurrences };
}

/** The state being looked at: a chosen state, else the state of a chosen area, else Lagos. */
export function stateOf(p: ListingParams): string {
  const area = p.areas[0];
  const fromArea = area && EVENT_STATES.find((s) => (s.areas as readonly string[]).includes(area))?.name;
  return p.states[0] ?? fromArea ?? "Lagos";
}

export const plural = (n: number) => `${n} ${n === 1 ? "event" : "events"}`;

export const clearFiltersHref = (p: ListingParams) => href({ ...p, ...NO_FILTERS });
