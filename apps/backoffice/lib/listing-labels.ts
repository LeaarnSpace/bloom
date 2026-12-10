import { WEEKDAY_SHORT_LABELS, type Frequency, type ListingSchedule } from "@bloom/core";
import { formatLocalDay } from "./format";

// Back-office wording for listing schedules. Format, price basis, weekday and
// step labels are core's (LISTING_FORMAT_LABELS etc.), shared with the provider app.

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  weekly: "Every week",
  fortnightly: "Every two weeks",
  monthly: "Every month",
};

export function describeSchedule(schedule: ListingSchedule | undefined): string {
  if (!schedule) return "Not set";
  if (schedule.kind === "one_off") {
    return `${formatLocalDay(schedule.date)}, ${schedule.startTime} for ${schedule.durationMinutes} min`;
  }
  const days = schedule.days.map((d) => WEEKDAY_SHORT_LABELS[d]).join(", ");
  const until = schedule.lastSession ? ` to ${formatLocalDay(schedule.lastSession)}` : ", ongoing";
  return `${days}, ${schedule.startTime}–${schedule.endTime}, ${FREQUENCY_LABELS[schedule.frequency].toLowerCase()} · from ${formatLocalDay(schedule.firstSession)}${until}`;
}
