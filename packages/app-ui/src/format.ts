// Display formatters shared by the apps. Pure functions, no React.
// Dates are formatted in the given IANA time zone (a provider's local day);
// stored instants are UTC ISO strings.

import { formatNaira } from "@bloom/core";

const DEFAULT_TZ = "Africa/Lagos";

export interface MoneyLike {
  amount: number;
  currency: string;
}

// "₦45,000" (core formatNaira). Whole units only; Bloom prices are not quoted in kobo.
export function formatMoney({ amount, currency }: MoneyLike): string {
  return currency === "NGN" ? formatNaira(amount) : `${currency} ${Math.round(amount).toLocaleString("en-NG")}`;
}

// "7 – 9" from age-band ids like "7-9"; several bands become one span.
export function formatAgeBands(bands: readonly string[]): string {
  const nums = bands.flatMap((b) => b.split("-").map(Number)).filter((n) => !Number.isNaN(n));
  if (nums.length === 0) return "";
  return `${Math.min(...nums)} – ${Math.max(...nums)}`;
}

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

function parts(date: Date, timeZone: string, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone, ...opts }).format(date);
}

// Calendar dates ("2026-12-14") are zone-free: format them at noon UTC.
function fromDay(day: string): Date {
  return new Date(`${day}T12:00:00Z`);
}

// "Mon 14 Dec"
export function formatDay(day: string): string {
  return parts(fromDay(day), "UTC", { weekday: "short", day: "numeric", month: "short" });
}

// "14 Dec", for chart axes.
export function formatShortDay(day: string): string {
  return parts(fromDay(day), "UTC", { day: "numeric", month: "short" });
}

// "14 Dec 2026"
export function formatDate(day: string): string {
  return parts(fromDay(day), "UTC", { day: "numeric", month: "short", year: "numeric" });
}

// "14 – 18 Dec", "28 Dec – 2 Jan"
export function formatDayRange(first: string, last: string): string {
  const a = fromDay(first);
  const b = fromDay(last);
  const sameMonth = a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear();
  const end = parts(b, "UTC", { day: "numeric", month: "short" });
  return sameMonth ? `${a.getUTCDate()} – ${end}` : `${parts(a, "UTC", { day: "numeric", month: "short" })} – ${end}`;
}

// The local calendar day of an instant, as "YYYY-MM-DD".
export function localDay(iso: string | Date, timeZone = DEFAULT_TZ): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(iso),
  );
}

// Inbox-style stamp: "10:42" today, "Yesterday", "Mon" this week, else "3 Nov".
export function formatStamp(iso: string, timeZone = DEFAULT_TZ, now = new Date()): string {
  const date = new Date(iso);
  const day = localDay(date, timeZone);
  const today = localDay(now, timeZone);
  if (day === today) return parts(date, timeZone, { hour: "2-digit", minute: "2-digit", hour12: false });
  const days = Math.round((Date.parse(today) - Date.parse(day)) / 86_400_000);
  if (days === 1) return "Yesterday";
  if (days < 7) return parts(date, timeZone, { weekday: "short" });
  return parts(date, timeZone, { day: "numeric", month: "short" });
}

// "Today, 10:42" / "Mon 14 Dec, 09:00" for message threads.
export function formatMessageTime(iso: string, timeZone = DEFAULT_TZ, now = new Date()): string {
  const date = new Date(iso);
  const time = parts(date, timeZone, { hour: "2-digit", minute: "2-digit", hour12: false });
  const day = localDay(date, timeZone);
  if (day === localDay(now, timeZone)) return `Today, ${time}`;
  return `${parts(date, timeZone, { weekday: "short", day: "numeric", month: "short" })}, ${time}`;
}

// "2 days", "5 hours", "under an hour"
export function formatDuration(ms: number): string {
  const hours = ms / 3_600_000;
  if (hours < 1) return "under an hour";
  if (hours < 24) return `${Math.round(hours)} hour${Math.round(hours) === 1 ? "" : "s"}`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
