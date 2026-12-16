// Display formatters shared by the apps. Pure functions, no React.
// Dates are formatted in the given IANA time zone (a provider's local day);
// stored instants are UTC ISO strings.

import { formatNaira } from "@bloom/core";

// Times and calendar dates read the same on the website: core date-text.ts.
export { formatDate, formatDay, formatDayRange, formatShortDay, formatTime, formatTimeRange } from "@bloom/core";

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

function parts(date: Date, timeZone: string, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone, ...opts }).format(date);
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
