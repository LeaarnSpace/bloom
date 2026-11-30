import type { Frequency, ListingFormat, ListingSchedule, PriceBasis, Weekday } from "@bloom/core";
import { formatLocalDay } from "./format";

// Display wording for the listing vocabulary in core/catalog.

export const FORMAT_LABELS: Record<ListingFormat, string> = {
  venue: "At a venue",
  home: "At the child’s home",
  online: "Online",
};

export const PRICE_BASIS_LABELS: Record<PriceBasis, string> = {
  programme: "Programme",
  session: "Session",
  week: "Week",
  month: "Month",
  term: "Term",
};

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  weekly: "Every week",
  fortnightly: "Every two weeks",
  monthly: "Every month",
};

export const STEP_LABELS: Record<string, string> = {
  basics: "Activity basics",
  audience: "Audience and format",
  schedule: "Schedule",
  price: "Price",
};

export function describeSchedule(schedule: ListingSchedule | undefined): string {
  if (!schedule) return "Not set";
  if (schedule.kind === "one_off") {
    return `${formatLocalDay(schedule.date)}, ${schedule.startTime} for ${schedule.durationMinutes} min`;
  }
  const days = schedule.days.map((d) => WEEKDAY_LABELS[d]).join(", ");
  const until = schedule.lastSession ? ` to ${formatLocalDay(schedule.lastSession)}` : ", ongoing";
  return `${days}, ${schedule.startTime}–${schedule.endTime}, ${FREQUENCY_LABELS[schedule.frequency].toLowerCase()} · from ${formatLocalDay(schedule.firstSession)}${until}`;
}
