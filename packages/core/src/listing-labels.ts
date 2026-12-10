import type { ListingFormat, PriceBasis, Weekday } from "./catalog";
import type { ListingStep } from "./listing-rules";

// How the listing vocabulary reads, in every app.

export const LISTING_FORMAT_LABELS: Record<ListingFormat, string> = {
  venue: "In person",
  home: "At home",
  online: "Online",
};

export const PRICE_BASIS_LABELS: Record<PriceBasis, string> = {
  programme: "Per programme",
  session: "Per session",
  week: "Per week",
  month: "Per month",
  term: "Per term",
};

export const LISTING_STEP_LABELS: Record<ListingStep, string> = {
  basics: "Activity basics",
  audience: "Audience and format",
  schedule: "Schedule",
  price: "Price and inclusions",
};

export const WEEKDAY_SHORT_LABELS: Record<Weekday, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};
