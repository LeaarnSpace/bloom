import {
  addDays,
  EVENT_STATES,
  localDate,
  PLATFORM_TIME_ZONE,
  type EventOccurrence,
  type LocalDate,
} from "@bloom/core";
import { services } from "@/events/services";
import { endOfMonth, groupOccurrences, planView, rangeLabel, type DateGroup, type ViewPlan } from "./dates";
import { hasFilters, href, NO_FILTERS, toQuery, type ListingParams } from "./params";

// Everything the What's on page shows, loaded in one go for either design.

const WEEKEND = [6, 7];

// How a design lays the results out.
export interface ListingLayout {
  /** Occurrences per page; designs that show everything use one big page. */
  pageSize: number;
  /** Spotlight events above the results. */
  spotlight: number;
}
export const SHOW_ALL: ListingLayout = { pageSize: 300, spotlight: 2 };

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
  /** 1-based, and never past the last page. */
  page: number;
  pages: number;
  spotlight: EventOccurrence[];
  groups: { group: DateGroup; occurrences: EventOccurrence[] }[];
  /** Days from today to the end of next month that have something on. */
  eventDays: LocalDate[];
  /** Only when nothing matched. */
  empty?: { suggestions: Suggestion[]; popular: EventOccurrence[] };
}

export const lagosToday = () => localDate(new Date(), PLATFORM_TIME_ZONE);

export async function loadListing(
  p: ListingParams,
  layout: ListingLayout = SHOW_ALL,
  today = lagosToday(),
): Promise<Listing> {
  const { events } = services();
  const plan = planView(p.view, today, p.date);
  const query = { ...toQuery(p), from: plan.from, to: plan.to, weekdays: plan.weekendsOnly ? WEEKEND : undefined };
  const calendarEnd = endOfMonth(addDays(endOfMonth(today), 1));

  const pageOf = (n: number) => events.search({ ...query, limit: layout.pageSize, offset: (n - 1) * layout.pageSize });
  const requested = p.page;
  const [first, spotlight, eventDays] = await Promise.all([
    pageOf(requested),
    events.search({ ...query, tier: "spotlight", sort: "soonest", limit: 20 }),
    events.datesWithEvents({ from: today, to: calendarEnd }),
  ]);

  // A page past the end (an old link, fewer events now, or a design that
  // shows everything on one page): show the last one.
  const pages = Math.max(1, Math.ceil(first.total / layout.pageSize));
  const page = Math.min(requested, pages);
  const result = page === requested ? first : await pageOf(page);

  const listing: Listing = {
    today,
    plan,
    rangeText: rangeLabel(plan.from, plan.to),
    total: result.total,
    page,
    pages,
    spotlight: firstOfEach(spotlight.occurrences).slice(0, layout.spotlight),
    groups: groupOccurrences(plan, result.occurrences),
    eventDays,
  };
  if (result.total === 0 && hasFilters(p)) listing.empty = await emptyHelp(p, plan, today);
  return listing;
}

// A weekly event shows once in the spotlight, on its next date.
function firstOfEach(occurrences: EventOccurrence[]) {
  const seen = new Set<string>();
  return occurrences.filter((o) => !seen.has(o.event.id) && seen.add(o.event.id));
}

// Ways out of an empty result, each with how many events it would show.
async function emptyHelp(p: ListingParams, plan: ViewPlan, today: LocalDate) {
  const { events } = services();
  const weekdays = plan.weekendsOnly ? WEEKEND : undefined;
  const count = (params: ListingParams, from: LocalDate, to: LocalDate, days = weekdays) =>
    events.search({ ...toQuery(params), from, to, weekdays: days, limit: 1 }).then((r) => r.total);

  const state = stateOf(p);
  const wholeState: ListingParams = { ...p, areas: [], states: [state], online: false };
  const online: ListingParams = { ...p, areas: [], states: [], online: true };
  const month = planView("month", today);

  const [inState, thisMonth, popular] = await Promise.all([
    count(wholeState, plan.from, plan.to),
    count(p, month.from, month.to, undefined),
    events.search({ from: plan.from, to: plan.to, weekdays, states: [state], limit: 3 }),
  ]);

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
