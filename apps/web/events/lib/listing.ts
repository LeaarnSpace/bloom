import { addDays, NIGERIAN_STATES, sortAreas, type EventQuery, type LocalDate } from "@bloom/core";
import { daysWithCards, searchCards, type CardEvent, type CardOccurrence } from "./card-event";
import { endOfMonth, groupOccurrences, planView, rangeLabel, WEEKEND, type DateGroup, type ViewPlan } from "./dates";
import { DEFAULT_PARAMS, hasFilters, href, NO_FILTERS, toQuery, type ListingParams } from "./params";

// Everything the What's on page shows, worked out from the upcoming events
// (card fields, see catalogue.ts). Pure, so the server can build the first
// view and the browser every other one, without asking the server again.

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
  spotlight: CardOccurrence[];
  groups: ResultGroup[];
  /** Days from today to the end of next month that have something on. */
  eventDays: LocalDate[];
  /** The places to filter by, with how many results each would give. */
  places: Places;
  /** Only when nothing matched. */
  empty?: { suggestions: Suggestion[]; popular: CardOccurrence[] };
}

export interface PlaceCount {
  name: string;
  /** Results in this view with the other filters as they are. */
  count: number;
}

export interface Places {
  /** States with an upcoming event (or ticked), in the usual order, each with its areas likewise. */
  states: (PlaceCount & { areas: PlaceCount[] })[];
  /** Only when there's an upcoming online event (or Online is ticked). */
  online?: number;
}

export interface ResultGroup {
  group: DateGroup;
  occurrences: CardOccurrence[];
}

export { platformToday as lagosToday } from "@bloom/core";

export function buildListing(events: CardEvent[], p: ListingParams, layout: ListingLayout, today: LocalDate): Listing {
  const plan = planView(p.view, today, p.date);
  const query = { ...toQuery(p), from: plan.from, to: plan.to, weekdays: plan.weekendsOnly ? WEEKEND : undefined };
  const found = searchCards(events, query);
  // A daily event shows once in a view of several days (on its first day in
  // the view, labelled with how long it runs), not on every one of them.
  const result = plan.view === "date" ? found : onceEach(found);
  const spotlight = searchCards(events, { ...query, tier: "spotlight", sort: "soonest" });
  const calendarEnd = endOfMonth(addDays(endOfMonth(today), 1));

  const listing: Listing = {
    today,
    plan,
    rangeText: rangeLabel(plan.from, plan.to),
    total: result.total,
    spotlight: firstOfEach(spotlight.occurrences).slice(0, layout.spotlight),
    groups: groupOccurrences(plan, result.occurrences),
    eventDays: daysWithCards(events, { from: today, to: calendarEnd }),
    places: placesFor(events, p, plan, query),
  };
  if (result.total === 0 && hasFilters(p)) listing.empty = emptyHelp(events, p, plan, today, listing.places);
  return listing;
}

// A place is listed when any upcoming event is there, whatever the view, so
// the list doesn't change as dates and filters do; only the counts do. Each
// count is what ticking that place alone would show: this view's results with
// every filter but the place ones.
function placesFor(events: CardEvent[], p: ListingParams, plan: ViewPlan, query: EventQuery): Places {
  const present = new Map<string, Set<string>>();
  const add = (state: string, area?: string) => {
    const areas = present.get(state) ?? present.set(state, new Set()).get(state)!;
    if (area) areas.add(area);
  };
  let online = p.online;
  for (const e of events) {
    if (e.online) online = true;
    else if (e.state) add(e.state, e.area);
  }
  for (const state of p.states) add(state);
  // A ticked area stays listed under its state while no event in view uses it.
  for (const area of p.areas) {
    const state = events.find((e) => e.area?.toLowerCase() === area.toLowerCase())?.state;
    if (state) add(state, area);
  }

  const found = searchCards(events, { ...query, states: undefined, areas: undefined, online: undefined });
  const results = plan.view === "date" ? found : onceEach(found);
  const count = new Map<string, number>();
  const bump = (k: string) => count.set(k, (count.get(k) ?? 0) + 1);
  for (const { event: e } of results.occurrences) {
    if (e.online) bump("online");
    else {
      if (e.state) bump(`state:${e.state}`);
      if (e.area) bump(`area:${e.area}`);
    }
  }

  const order = (list: readonly string[]) => (a: string, b: string) =>
    (list.indexOf(a) + 1 || 999) - (list.indexOf(b) + 1 || 999) || a.localeCompare(b);
  const states = [...present.keys()].sort(order(NIGERIAN_STATES)).map((name) => ({
    name,
    count: count.get(`state:${name}`) ?? 0,
    areas: sortAreas([...present.get(name)!]).map((area) => ({ name: area, count: count.get(`area:${area}`) ?? 0 })),
  }));
  return { states, online: online ? (count.get("online") ?? 0) : undefined };
}

/** A page's listing as the server sends it (the bare URL's, unless given): only the results shown at first. */
export function firstView(
  events: CardEvent[],
  layout: ListingLayout,
  today: LocalDate,
  params: ListingParams = DEFAULT_PARAMS,
): Listing {
  const listing = buildListing(events, params, layout, today);
  return { ...listing, groups: firstOccurrences(listing.groups, layout.step) };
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

function onceEach({ occurrences }: { occurrences: CardOccurrence[] }) {
  const seen = new Set<string>();
  const kept = occurrences.filter(
    (o) => o.event.repeats !== "daily" || (!seen.has(o.event.id) && seen.add(o.event.id)),
  );
  return { occurrences: kept, total: kept.length };
}

// A weekly event shows once in the spotlight, on its next date.
function firstOfEach(occurrences: CardOccurrence[]) {
  const seen = new Set<string>();
  return occurrences.filter((o) => !seen.has(o.event.id) && seen.add(o.event.id));
}

// Ways out of an empty result, each with how many events it would show.
function emptyHelp(events: CardEvent[], p: ListingParams, plan: ViewPlan, today: LocalDate, places: Places) {
  const weekdays = plan.weekendsOnly ? WEEKEND : undefined;
  const count = (params: ListingParams, from: LocalDate, to: LocalDate, days = weekdays) =>
    onceEach(searchCards(events, { ...toQuery(params), from, to, weekdays: days })).total;

  const state = stateOf(p, places);
  const wholeState: ListingParams = { ...p, areas: [], states: [state], online: false };
  const online: ListingParams = { ...p, areas: [], states: [], online: true };
  const month = planView("month", today);

  const inState = count(wholeState, plan.from, plan.to);
  const thisMonth = count(p, month.from, month.to, undefined);
  const popular = firstOfEach(
    searchCards(events, { from: plan.from, to: plan.to, weekdays, states: [state] }).occurrences,
  ).slice(0, 3);

  const suggestions: Suggestion[] = [];
  if (p.areas.length && inState)
    suggestions.push({ label: `All of ${state} · ${plural(inState)}`, href: href(wholeState) });
  if (!p.online) suggestions.push({ label: "Online events", href: href(online) });
  if (p.view !== "month" && thisMonth)
    suggestions.push({ label: `This month · ${plural(thisMonth)}`, href: href(p, { view: "month", date: undefined }) });
  return { suggestions, popular };
}

/** The state being looked at: a chosen state, else the state of a chosen area, else Lagos. */
export function stateOf(p: ListingParams, places?: Places): string {
  const area = p.areas[0]?.toLowerCase();
  const fromArea = area && places?.states.find((st) => st.areas.some((a) => a.name.toLowerCase() === area))?.name;
  return p.states[0] ?? fromArea ?? "Lagos";
}

export const plural = (n: number) => `${n} ${n === 1 ? "event" : "events"}`;

export const clearFiltersHref = (p: ListingParams) => href({ ...p, ...NO_FILTERS });
