// How times and calendar dates read in every app. Pure functions.

// "9:00am", "9am" (whole hours drop the minutes when `compact`).
export function formatTime(hhmm: string, compact = false): string {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 || 12;
  return compact && m === 0 ? `${hour}${suffix}` : `${hour}:${String(m).padStart(2, "0")}${suffix}`;
}

// "9 – 11am", "9:30am – 12pm"
export function formatTimeRange(start: string, end: string): string {
  const s = formatTime(start, true);
  const e = formatTime(end, true);
  const sameHalf = s.slice(-2) === e.slice(-2);
  return `${sameHalf ? s.slice(0, -2) : s} – ${e}`;
}

// Calendar dates ("2026-12-14") are zone-free: format them at noon UTC.
const parts = (date: Date, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts }).format(date);

function fromDay(day: string): Date {
  return new Date(`${day}T12:00:00Z`);
}

// "Mon 14 Dec"
export function formatDay(day: string): string {
  return parts(fromDay(day), { weekday: "short", day: "numeric", month: "short" });
}

// "14 Dec", for chart axes.
export function formatShortDay(day: string): string {
  return parts(fromDay(day), { day: "numeric", month: "short" });
}

// "14 Dec 2026"
export function formatDate(day: string): string {
  return parts(fromDay(day), { day: "numeric", month: "short", year: "numeric" });
}

// "14 – 18 Dec", "28 Dec – 2 Jan"
export function formatDayRange(first: string, last: string): string {
  const a = fromDay(first);
  const b = fromDay(last);
  const sameMonth = a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear();
  const end = parts(b, { day: "numeric", month: "short" });
  return sameMonth ? `${a.getUTCDate()} – ${end}` : `${parts(a, { day: "numeric", month: "short" })} – ${end}`;
}
