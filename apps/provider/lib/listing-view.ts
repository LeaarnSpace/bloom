import {
  AGE_BANDS,
  CITIES,
  WEEKDAYS,
  categoryShortName,
  isListingStepComplete,
  type Listing,
  type ListingInput,
  type ListingStep,
  type Provider,
  type Weekday,
} from "@bloom/core";
import {
  formatDate,
  formatDay,
  formatMoney,
  formatTimeRange,
  type ActivityCardProps,
  type ChecklistState,
  type IconName,
  type PillTone,
} from "@bloom/app-ui";
import { fileUrl } from "./uploads";

// How listings read in the provider app (cards, status chips, ready check).

export const DEFAULT_COVER = "/images/listing-cover.png";

const DAY_SHORT: Record<Weekday, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};
const DAY_PLURAL: Record<Weekday, string> = {
  mon: "Mondays",
  tue: "Tuesdays",
  wed: "Wednesdays",
  thu: "Thursdays",
  fri: "Fridays",
  sat: "Saturdays",
  sun: "Sundays",
};

export const FORMAT_LABELS = { venue: "In person", home: "At home", online: "Online" } as const;

export const PRICE_BASIS_LABELS = {
  programme: "Per programme",
  session: "Per session",
  week: "Per week",
  month: "Per month",
  term: "Per term",
} as const;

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

function endOf(start: string, minutes: number): string {
  const [h = 0, m = 0] = start.split(":").map(Number);
  const total = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

// Card footer line: "Mon–Fri, 9–11am", "Mon 14 Dec, 9–11am".
export function whenLine(l: ListingInput): string {
  const s = l.schedule;
  if (!s) return "";
  if (s.kind === "recurring") return `${formatDays(s.days)}, ${compactRange(s.startTime, s.endTime)}`;
  return `${formatDay(s.date)}, ${compactRange(s.startTime, endOf(s.startTime, s.durationMinutes))}`;
}

// Card "Dates & schedule": "School holidays (December) · 14 Dec 2026 – 18 Dec 2026".
export function datesLine(l: ListingInput): string {
  const s = l.schedule;
  if (!s) return "";
  const dates =
    s.kind === "one_off"
      ? formatDate(s.date)
      : s.lastSession
        ? `${formatDate(s.firstSession)} – ${formatDate(s.lastSession)}`
        : l.season === "All year"
          ? "Ongoing"
          : `From ${formatDate(s.firstSession)}`;
  return [l.season, dates].filter(Boolean).join(" · ");
}

// Ready-check line: "Recurring · Mon – Fri, 9 – 11am".
export function scheduleSummary(l: ListingInput): string {
  const s = l.schedule;
  if (!s) return "";
  if (s.kind === "recurring")
    return `Recurring · ${formatDays(s.days, true)}, ${formatTimeRange(s.startTime, s.endTime)}`;
  return `One-off · ${formatDay(s.date)}, ${formatTimeRange(s.startTime, endOf(s.startTime, s.durationMinutes))}`;
}

// "7–9 years" across the chosen bands.
export function agesLine(l: ListingInput): string {
  const bands = AGE_BANDS.filter((b) => l.ageBands?.includes(b.id));
  if (!bands.length) return "";
  return `${Math.min(...bands.map((b) => b.min))}–${Math.max(...bands.map((b) => b.max))} years`;
}

export function priceLine(l: ListingInput): string {
  return l.price && l.priceBasis ? `${formatMoney(l.price)} per ${l.priceBasis}` : "";
}

export function coverUrl(l: ListingInput): string {
  return l.cover ? fileUrl(l.cover) : DEFAULT_COVER;
}

function ratingLine(l: Partial<Listing>): string {
  if (!l.status || l.status === "draft") return "New listing";
  if (!l.rating) return "No reviews yet";
  return `★ ${l.rating.average.toFixed(1)}  ·  ${l.rating.count} review${l.rating.count === 1 ? "" : "s"}`;
}

export function cardProps(l: ListingInput & Partial<Listing>): ActivityCardProps {
  const category = l.category ? categoryShortName(l.category) : "";
  return {
    image: coverUrl(l),
    eyebrow: [category, l.tags?.[0]].filter(Boolean).join(" · "),
    title: l.title,
    place: l.format === "online" ? "Online" : (l.area ?? ""),
    rating: ratingLine(l),
    dates: datesLine(l),
    ages: agesLine(l),
    format: l.format ? FORMAT_LABELS[l.format] : "",
    when: whenLine(l),
    price: l.price ? formatMoney(l.price) : "",
    basis: l.price ? l.priceBasis : undefined,
  };
}

export interface ListingStatusView {
  label: string;
  tone: PillTone;
}

// Status chips on My listings (439:9780): Published, Draft, plus the review states.
export function listingStatus(l: Listing): ListingStatusView {
  switch (l.status) {
    case "approved":
      return l.pausedAt ? { label: "Paused", tone: "neutral" } : { label: "Published", tone: "success" };
    case "pending":
      return { label: "In review", tone: "info" };
    case "rejected":
      return { label: "Not approved", tone: "danger" };
    default:
      return { label: "Draft", tone: "warning" };
  }
}

export const LISTING_STEP_PATHS: Record<ListingStep | "preview", string> = {
  basics: "basics",
  audience: "audience",
  schedule: "schedule",
  price: "price",
  preview: "preview",
};

export interface ReadyCheck {
  step: ListingStep;
  icon: IconName;
  title: string;
  state: ChecklistState;
  status: string;
}

// Figma "Ready check" (439:10229).
export function readyChecks(l: ListingInput): ReadyCheck[] {
  const row = (step: ListingStep, icon: IconName, title: string, done: string): ReadyCheck => {
    const complete = isListingStepComplete(l, step);
    return {
      step,
      icon,
      title,
      state: complete ? "complete" : "missing",
      status: complete ? done : "Missing — finish this step to publish",
    };
  };
  return [
    row("basics", "clipboard", "Activity basics", "Complete"),
    row("audience", "users", "Audience and format", "Complete"),
    row("schedule", "calendar", "Schedule", scheduleSummary(l)),
    row("price", "receipt", "Price and inclusions", priceLine(l)),
  ];
}

// A new listing before its first save: the provider's city and area.
export function blankListing(provider: Provider): ListingInput {
  const city = CITIES.find((c) => c.name === provider.city) ?? CITIES[0]!;
  return { title: "", description: "", category: "", city: city.name, area: provider.area, location: city.centre };
}
