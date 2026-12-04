import { addDays, daySetOf, type EventOccurrence, type EventSchedule, type LocalDate } from "@bloom/core";

// Date views of the What's on page. Everything here works on calendar dates
// ("YYYY-MM-DD") in Lagos time; "today" is passed in, so it is testable and
// never depends on the server's clock zone.

export const VIEWS = ["week", "weekends", "month", "date"] as const;
export type View = (typeof VIEWS)[number];
/** What the page shows with no date chosen (left out of URLs). */
export const DEFAULT_VIEW: View = "month";

const utc = (date: LocalDate) => new Date(`${date}T00:00:00Z`);
const format = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
  return (date: LocalDate) => f.format(utc(date));
};

export const weekdayShort = format({ weekday: "short" }); // "Sat"
export const weekdayLong = format({ weekday: "long" }); // "Saturday"
export const dayOfMonth = (date: LocalDate) => String(Number(date.slice(8)));
export const monthShort = format({ month: "short" }); // "Nov"
export const monthLong = format({ month: "long" }); // "November"

/** "Sat 7 Nov" */
export const shortDate = (date: LocalDate) => `${weekdayShort(date)} ${dayOfMonth(date)} ${monthShort(date)}`;
/** "Saturday, 7 Nov" */
export const longDate = (date: LocalDate) => `${weekdayLong(date)}, ${dayOfMonth(date)} ${monthShort(date)}`;

/**
 * How long a daily event runs: "Daily · 12 Dec – 3 Jan", "Weekdays · 14 – 31 Dec".
 * Undefined for other events (their date says it all).
 */
export function runLabel(e: Pick<EventSchedule, "repeats" | "startDate" | "repeatUntil" | "days">): string | undefined {
  if (e.repeats !== "daily" || !e.repeatUntil) return undefined;
  const set = daySetOf(e.days);
  const which = set === "weekdays" ? "Weekdays" : set === "weekends" ? "Weekends" : "Daily";
  const from = `${dayOfMonth(e.startDate)} ${monthShort(e.startDate)}`;
  const to = `${dayOfMonth(e.repeatUntil)} ${monthShort(e.repeatUntil)}`;
  const sameMonth = e.startDate.slice(0, 7) === e.repeatUntil.slice(0, 7);
  return `${which} · ${sameMonth ? dayOfMonth(e.startDate) : from} – ${to}`;
}

/** "Sat 7 – Fri 13 Nov", or "Mon 30 Nov – Sun 6 Dec" across months, or "Mon 30 Nov" for one day. */
export function rangeLabel(from: LocalDate, to: LocalDate): string {
  if (from === to) return shortDate(from);
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `${sameMonth ? `${weekdayShort(from)} ${dayOfMonth(from)}` : shortDate(from)} – ${shortDate(to)}`;
}

/** 0 = Monday … 6 = Sunday. */
export const weekdayIndex = (date: LocalDate) => (utc(date).getUTCDay() + 6) % 7;
export const sundayOf = (date: LocalDate) => addDays(date, 6 - weekdayIndex(date));
export const mondayOf = (date: LocalDate) => addDays(date, -weekdayIndex(date));
export const isWeekend = (date: LocalDate) => weekdayIndex(date) >= 5;

export function endOfMonth(date: LocalDate): LocalDate {
  const d = utc(date);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
}

export function isLocalDate(value: string | undefined): value is LocalDate {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(utc(value).getTime());
}

/** 12-hour clock as drawn: "9:00", "10:30". */
function clock(time: string): { text: string; pm: boolean } {
  const [h, m] = time.split(":").map(Number) as [number, number];
  return { text: `${h % 12 || 12}:${String(m).padStart(2, "0")}`, pm: h >= 12 };
}

/**
 * "9:00 – 10:30am", or "11:00am – 1:00pm" when the two halves of the day
 * differ. `bothSuffixes` always marks both ("10:00am – 11:30am").
 */
export function timeRange(start: string, end: string, bothSuffixes = false): string {
  const a = clock(start);
  const b = clock(end);
  const suffix = (pm: boolean) => (pm ? "pm" : "am");
  return `${a.text}${a.pm === b.pm && !bothSuffixes ? "" : suffix(a.pm)} – ${b.text}${suffix(b.pm)}`;
}

// A heading and the days under it.
export interface DateGroup {
  key: string;
  title: string;
  /** The dates the group covers, e.g. "Sat 14 – Sun 15 Nov". */
  range?: string;
  from: LocalDate;
  to: LocalDate;
  /** Set on this and next week's (or weekend's) group; designs title the rest their own way. */
  relative?: "this" | "next";
}

export interface ViewPlan {
  view: View;
  /** The dates to load. */
  from: LocalDate;
  to: LocalDate;
  /** Only Saturdays and Sundays are shown. */
  weekendsOnly: boolean;
  /** Bold end of the page title: "Fun events for kids …". */
  titleEnd: string;
  groups: DateGroup[];
  /** The "Show next week" button under the results. */
  next?: { label: string; view: View; from: LocalDate };
}

const WEEKENDS_SHOWN = 4;

export function planView(view: View, today: LocalDate, anchor?: LocalDate): ViewPlan {
  // Never look back before today.
  const start = anchor && anchor > today ? anchor : today;

  if (view === "date") {
    return {
      view,
      from: start,
      to: start,
      weekendsOnly: false,
      titleEnd: start === today ? "today" : `on ${shortDate(start)}`,
      groups: [{ key: start, title: dayTitle(start, today), from: start, to: start }],
    };
  }

  if (view === "weekends") {
    // From this weekend's first remaining day through the next few Sundays.
    const firstSunday = sundayOf(start);
    const first = weekdayIndex(start) === 6 ? start : addDays(firstSunday, -1);
    const groups = Array.from({ length: WEEKENDS_SHOWN }, (_, i): DateGroup => {
      const sunday = addDays(firstSunday, i * 7);
      const from = i === 0 ? first : addDays(sunday, -1);
      const thisWeek = sundayOf(today);
      const relative = sunday === thisWeek ? "this" : sunday === addDays(thisWeek, 7) ? "next" : undefined;
      const title =
        relative === "this"
          ? "This weekend"
          : relative === "next"
            ? "Next weekend"
            : `Weekend of ${dayOfMonth(from)} ${monthLong(from)}`;
      return { key: sunday, title, range: rangeLabel(from, sunday), from, to: sunday, relative };
    });
    return {
      view,
      from: first,
      to: groups.at(-1)!.to,
      weekendsOnly: true,
      titleEnd: "this weekend",
      groups,
    };
  }

  if (view === "month") {
    const to = endOfMonth(start);
    const groups: DateGroup[] = [];
    for (let from = start; from <= to; from = addDays(sundayOf(from), 1)) {
      const end = sundayOf(from) < to ? sundayOf(from) : to;
      const relative =
        mondayOf(from) === mondayOf(today)
          ? "this"
          : mondayOf(from) === addDays(mondayOf(today), 7)
            ? "next"
            : undefined;
      const title =
        relative === "this"
          ? "This week"
          : relative === "next"
            ? "Next week"
            : `Week of ${dayOfMonth(from)} ${monthLong(from)}`;
      groups.push({ key: from, title, range: rangeLabel(from, end), from, to: end, relative });
    }
    const nextMonth = addDays(to, 1);
    return {
      view,
      from: start,
      to,
      weekendsOnly: false,
      titleEnd: start.slice(0, 7) === today.slice(0, 7) ? "this month" : `in ${monthLong(start)}`,
      groups,
      next: { label: `Show ${monthLong(nextMonth)} events`, view: "month", from: nextMonth },
    };
  }

  // Week: one heading per day, through Sunday.
  const to = sundayOf(start);
  const groups: DateGroup[] = [];
  for (let day = start; day <= to; day = addDays(day, 1)) {
    groups.push({ key: day, title: dayTitle(day, today), from: day, to: day });
  }
  const current = mondayOf(start) === mondayOf(today);
  return {
    view: "week",
    from: start,
    to,
    weekendsOnly: false,
    titleEnd: current
      ? "this week"
      : mondayOf(start) === addDays(mondayOf(today), 7)
        ? "next week"
        : `from ${shortDate(start)}`,
    groups,
    next: { label: "Show next week", view: "week", from: addDays(to, 1) },
  };
}

/** "24th", "1st", "22nd". */
export function ordinal(date: LocalDate): string {
  const n = Number(date.slice(8));
  const suffix =
    n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th";
  return `${n}${suffix}`;
}

/** "24th-30th of November", or "29th of November-6th of December" across months. */
export function ordinalRange(from: LocalDate, to: LocalDate): string {
  return from.slice(0, 7) === to.slice(0, 7)
    ? `${ordinal(from)}-${ordinal(to)} of ${monthLong(to)}`
    : `${ordinal(from)} of ${monthLong(from)}-${ordinal(to)} of ${monthLong(to)}`;
}

function dayTitle(date: LocalDate, today: LocalDate): string {
  return date === today ? `Today · ${longDate(date)}` : longDate(date);
}

/** Puts each occurrence under its heading; headings with nothing on are dropped. */
export function groupOccurrences(plan: ViewPlan, occurrences: EventOccurrence[]) {
  const shown = plan.weekendsOnly ? occurrences.filter((o) => isWeekend(o.date)) : occurrences;
  return plan.groups
    .map((group) => ({ group, occurrences: shown.filter((o) => o.date >= group.from && o.date <= group.to) }))
    .filter((g) => g.occurrences.length > 0);
}
