import { AGE_BANDS, WEEKDAYS, type Weekday } from "./catalog";
import { formatDate, formatDay, formatDayRange, formatTimeRange } from "./date-text";
import type { ListingInput, ListingSchedule } from "./domain";
import { WEEKDAY_SHORT_LABELS as DAY_SHORT } from "./listing-labels";
import { addDays, platformToday, type LocalDate } from "./time";

// How a listing's dates and ages read on its cards, in the provider app and on
// the website, and when its sessions are.

const DAY_PLURAL: Record<Weekday, string> = {
  mon: "Mondays",
  tue: "Tuesdays",
  wed: "Wednesdays",
  thu: "Thursdays",
  fri: "Fridays",
  sat: "Saturdays",
  sun: "Sundays",
};

// "Mon–Fri", "Saturdays", "Mon, Wed, Fri" (`spaced` gives "Mon – Fri").
export function formatDays(days: readonly Weekday[], spaced = false): string {
  const sorted = WEEKDAYS.filter((d) => days.includes(d));
  if (sorted.length === 1) return DAY_PLURAL[sorted[0]!];
  const idx = sorted.map((d) => WEEKDAYS.indexOf(d));
  const consecutive = sorted.length > 2 && idx.every((n, i) => i === 0 || n === idx[i - 1]! + 1);
  if (consecutive) return `${DAY_SHORT[sorted[0]!]}${spaced ? " – " : "–"}${DAY_SHORT[sorted.at(-1)!]}`;
  return sorted.map((d) => DAY_SHORT[d]).join(", ");
}

function compactRange(start: string, end: string): string {
  return formatTimeRange(start, end).replace(" – ", "–");
}

export function endTimeOf(start: string, minutes: number): string {
  const [h = 0, m = 0] = start.split(":").map(Number);
  const total = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

// Card footer line: "Mon–Fri, 9–11am", "Mon 14 Dec, 9–11am".
export function whenLine(l: ListingInput): string {
  const s = l.schedule;
  if (!s) return "";
  if (s.kind === "recurring") return `${formatDays(s.days)}, ${compactRange(s.startTime, s.endTime)}`;
  return `${formatDay(s.date)}, ${compactRange(s.startTime, endTimeOf(s.startTime, s.durationMinutes))}`;
}

// Card "Dates & schedule": "School holidays (December) · 14 Dec 2026 – 18 Dec 2026".
// "Ongoing" only once an all-year class has started; before that it says when
// it starts ("From 11 Jan 2027").
export function datesLine(l: ListingInput, today: LocalDate = platformToday()): string {
  const s = l.schedule;
  if (!s) return "";
  const dates =
    s.kind === "one_off"
      ? formatDate(s.date)
      : s.lastSession
        ? `${formatDate(s.firstSession)} – ${formatDate(s.lastSession)}`
        : l.season === "All year" && s.firstSession <= today
          ? "Ongoing"
          : `From ${formatDate(s.firstSession)}`;
  return [l.season, dates].filter(Boolean).join(" · ");
}

// When it runs, in a few words, for a shared link: "14 – 18 Dec", "Saturdays", "Sat 19 Dec".
export function runLine(l: Pick<ListingInput, "schedule">): string {
  const s = l.schedule;
  if (!s) return "";
  if (s.kind === "one_off") return formatDay(s.date);
  return s.lastSession ? formatDayRange(s.firstSession, s.lastSession) : formatDays(s.days);
}

// "7–9 years" across the chosen bands.
export function agesLine(l: ListingInput): string {
  const bands = AGE_BANDS.filter((b) => l.ageBands?.includes(b.id));
  if (!bands.length) return "";
  return `${Math.min(...bands.map((b) => b.min))}–${Math.max(...bands.map((b) => b.max))} years`;
}

/** The activity's next session from `today`; undefined once it is over (or has no dates yet). */
export function nextSession(schedule: ListingSchedule | undefined, today: LocalDate): LocalDate | undefined {
  if (!schedule) return undefined;
  if (schedule.kind === "one_off") return schedule.date >= today ? schedule.date : undefined;
  let day = schedule.firstSession > today ? schedule.firstSession : today;
  // The first of its weekdays from then. Fortnightly and monthly classes are
  // taken as weekly here: only the first session is known for certain.
  for (let i = 0; i < 7; i++, day = addDays(day, 1)) {
    if (schedule.lastSession && day > schedule.lastSession) return undefined;
    const weekday = WEEKDAYS[(new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7]!;
    if (schedule.days.includes(weekday)) return day;
  }
  return undefined;
}

/** Its last session has passed. A listing without dates isn't over. */
export const isListingOver = (l: Pick<ListingInput, "schedule">, today: LocalDate): boolean =>
  !!l.schedule && !nextSession(l.schedule, today);
