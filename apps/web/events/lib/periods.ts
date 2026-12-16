import { addDays, type LocalDate } from "@bloom/core";
import { searchCards, type CardEvent } from "./card-event";
import { isLocalDate, planView, rangeLabel, WEEKEND, type View } from "./dates";
import { BASE_PATH, withBase } from "./paths";

// The shareable pages of What's on: /events/today, /events/this-week and
// /events/this-weekend. Each is the listing on that date view, with its own
// preview in chat apps. They always mean the current day, week or weekend,
// whenever they're opened.

export const PERIODS = [
  { id: "today", label: "Today", view: "date" },
  { id: "this-week", label: "This week", view: "week" },
  { id: "this-weekend", label: "This weekend", view: "weekends" },
] as const satisfies { id: string; label: string; view: View }[];
export type Period = (typeof PERIODS)[number]["id"];

const find = (id: string | undefined) => PERIODS.find((p) => p.id === id);
export const isPeriod = (id: string): id is Period => !!find(id);

/** The period a path is for ("/events/today" → "today"), if it is one. */
export function periodOfPath(path: string): Period | undefined {
  const [base, id, ...rest] = path.split("/").filter(Boolean);
  return `/${base}` === BASE_PATH && rest.length === 0 ? find(id)?.id : undefined;
}

/** The listing choices a period stands for, as a query string ("?view=week"). */
export const periodSearch = (period: Period) => `?view=${find(period)!.view}`;

/** The period a date view shows now, for the share panel to start on. */
export function periodOfView(view: View, date: LocalDate | undefined, today: LocalDate): Period | undefined {
  if (date && date !== today) return undefined;
  return PERIODS.find((p) => p.view === view)?.id;
}

/**
 * The address to share. `d` (the day it was shared) does nothing on the page:
 * it makes next week's link a new address, so chat apps don't show this
 * week's saved preview for it.
 */
export const periodHref = (period: Period, today: LocalDate) => withBase(`/${period}?d=${today}`);

export interface PeriodText {
  /** "What’s on for kids this weekend" */
  title: string;
  /** "this weekend" */
  when: string;
  /** "Sat 19 – Sun 20 Dec" */
  range: string;
  from: LocalDate;
  to: LocalDate;
}

export function periodText(period: Period, today: LocalDate): PeriodText {
  const plan = planView(find(period)!.view, today);
  // The weekends view goes on to later weekends; the period is only the first.
  const to = period === "this-weekend" ? plan.groups[0]!.to : plan.to;
  return {
    title: `What’s on for kids ${plan.titleEnd}`,
    when: plan.titleEnd,
    range: rangeLabel(plan.from, to),
    from: plan.from,
    to,
  };
}

/** The events on in a period, each once: Spotlight ones first, then the soonest. */
export function periodEvents(events: CardEvent[], period: Period, today: LocalDate): CardEvent[] {
  const { from, to } = periodText(period, today);
  const weekdays = period === "this-weekend" ? WEEKEND : undefined;
  const { occurrences } = searchCards(events, { from, to, weekdays, sort: "soonest" });
  const once = [...new Map(occurrences.map(({ event }) => [event.id, event])).values()];
  const spotlight = (e: CardEvent) => Number(e.tier === "spotlight");
  return once.sort((a, b) => spotlight(b) - spotlight(a));
}

const NAMED = 3;

/** The line under the preview's title: "Sip & Paint, Little Splash, Chess Club and 9 more". */
export function periodSummary(events: CardEvent[]): string {
  if (!events.length) return "New events are added every week. See what’s coming up on Bloom.";
  const names = events.slice(0, NAMED).map((e) => e.title);
  const more = events.length - names.length;
  if (more) return `${names.join(", ")} and ${more} more`;
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]!;
}

/** Pages and files kept per day are only made for days around now, so nobody can fill the cache with others. */
export const isNearToday = (day: string, today: LocalDate): day is LocalDate =>
  isLocalDate(day) && day >= addDays(today, -1) && day <= addDays(today, 1);

/** The preview picture's address; `count` changes it when events come or go. */
export const periodImageUrl = (period: Period, day: LocalDate, count: number) =>
  withBase(`/share/when/${period}/${day}?v=${count}`);
