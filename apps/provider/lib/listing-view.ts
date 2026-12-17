import {
  LISTING_FORMAT_LABELS,
  LISTING_STEP_LABELS,
  agesLine,
  categoryShortName,
  chosenCategories,
  datesLine,
  endTimeOf,
  formatDays,
  isListingStepComplete,
  stateCentre,
  whenLine,
  type Listing,
  type ListingInput,
  type ListingStep,
  type Provider,
} from "@bloom/core";
import {
  formatDay,
  formatMoney,
  formatTimeRange,
  type ActivityCardProps,
  type ChecklistState,
  type IconName,
  type PillTone,
} from "@bloom/app-ui";
import { DEFAULT_STATE } from "./options";
import { fileUrl } from "./uploads";

// How listings read in the provider app (cards, status chips, ready check).

export const DEFAULT_COVER = "/images/listing-cover.png";

// Ready-check line: "Recurring · Mon – Fri, 9 – 11am".
export function scheduleSummary(l: ListingInput): string {
  const s = l.schedule;
  if (!s) return "";
  if (s.kind === "recurring")
    return `Recurring · ${formatDays(s.days, true)}, ${formatTimeRange(s.startTime, s.endTime)}`;
  return `One-off · ${formatDay(s.date)}, ${formatTimeRange(s.startTime, endTimeOf(s.startTime, s.durationMinutes))}`;
}

export function priceLine(l: ListingInput): string {
  return l.price && l.priceBasis ? `${formatMoney(l.price)} per ${l.priceBasis}` : "";
}

// Cards are at most ~640px wide, so the 1280 size keeps them sharp on 2x screens.
const CARD_COVER_WIDTH = 1280;

export function coverUrl(l: ListingInput): string {
  return l.cover ? fileUrl(l.cover, CARD_COVER_WIDTH) : DEFAULT_COVER;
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
    format: l.format ? LISTING_FORMAT_LABELS[l.format] : "",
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

export interface ReadyCheck {
  step: ListingStep;
  icon: IconName;
  title: string;
  state: ChecklistState;
  status: string;
}

// Figma "Ready check" (439:10229).
export function readyChecks(l: ListingInput): ReadyCheck[] {
  const row = (step: ListingStep, icon: IconName, done: string): ReadyCheck => {
    const complete = isListingStepComplete(l, step);
    return {
      step,
      icon,
      title: LISTING_STEP_LABELS[step],
      state: complete ? "complete" : "missing",
      status: complete ? done : "Missing — finish this step to publish",
    };
  };
  return [
    row("basics", "clipboard", "Complete"),
    row("audience", "users", "Complete"),
    row("schedule", "calendar", scheduleSummary(l)),
    row("price", "receipt", priceLine(l)),
  ];
}

// A new listing before its first save: the provider's city and area, and
// their own category ticked (they can untick it).
export function blankListing(provider: Provider): ListingInput {
  const city = provider.city ?? DEFAULT_STATE;
  return {
    title: "",
    description: "",
    ...chosenCategories(provider.category ? [provider.category] : []),
    city,
    area: provider.area,
    location: stateCentre(city),
  };
}
