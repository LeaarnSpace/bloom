import { PLATFORM_TIME_ZONE, type LocalDate, type Money } from "@bloom/core";

// Admins work in Lagos time, whatever zone the server runs in.
const date = new Intl.DateTimeFormat("en-GB", {
  timeZone: PLATFORM_TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: PLATFORM_TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
// A LocalDate is already a Lagos calendar date: format it as UTC so it isn't shifted.
const dayMonth = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });
const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });

export const formatDate = (iso: string) => date.format(new Date(iso));
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
export const formatLocalDay = (day: LocalDate) => dayMonth.format(new Date(`${day}T00:00:00Z`));
export const formatMoney = (price?: Money) => (price ? naira.format(price.amount) : "Free / not set");
export const formatCount = (n: number) => n.toLocaleString("en-NG");
