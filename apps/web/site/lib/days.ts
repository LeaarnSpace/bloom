import { addDays, type LocalDate } from "@bloom/core";

/** A real "YYYY-MM-DD" day (not "2026-02-31"). */
export function isLocalDate(value: string | undefined): value is LocalDate {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime());
}

/** Pages and files kept per day are only made for days around now, so nobody can fill the cache with others. */
export const isNearToday = (day: string, today: LocalDate): day is LocalDate =>
  isLocalDate(day) && day >= addDays(today, -1) && day <= addDays(today, 1);
