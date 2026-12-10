import { DEFAULT_VIEW, type View } from "./dates";
import type { Listing, ListingLayout } from "./listing";
import { hasFilters, type ListingParams } from "./params";

// Words and choices both designs' listing pages share (each lays them out its own way).

export const QUICK_VIEWS: { view: View; label: string }[] = [
  { view: "month", label: "This month" },
  { view: "week", label: "This week" },
  { view: "weekends", label: "Weekends" },
];

export const BROWSE_COPY = {
  eyebrow: "What’s on",
  /** "Fun events for kids <this month>". */
  titleStart: "Fun events for kids",
  lead: "Weekly sessions, open days and family events for ages 5 to 15 across Lagos. Free and low-cost options included.",
};

/** The date view as a chip label ("This week", "Sat 12 Dec"); none for the default view. */
export function viewLabel(p: ListingParams, listing: Listing): string | undefined {
  if (p.view === DEFAULT_VIEW) return undefined;
  if (p.view === "date") return listing.rangeText;
  return QUICK_VIEWS.find((v) => v.view === p.view)?.label;
}

/** What the page says when nothing matches. */
export function emptyCopy(p: ListingParams, listing: Listing): { title: string; lead: string; filtered: boolean } {
  const place = p.areas[0] ?? p.states[0];
  const when = listing.plan.titleEnd;
  const filtered = hasFilters(p);
  return {
    filtered,
    title: filtered ? "No events match your filters" : `Nothing on ${when} yet`,
    lead: place
      ? `There’s nothing on in ${place} ${when}. Try a different date or area, or see what’s on nearby.`
      : filtered
        ? `Nothing matches ${when}. Try a different date or fewer filters.`
        : "New events are added every week. Try another date, or get the weekly round-up.",
  };
}

/** How each design lays the results out (the server builds the first view with the same). */
export const LAYOUTS = {
  clean: { spotlight: 2, step: 20 },
  /** More results load as the visitor scrolls ("Showing 12 events"). */
  warm: { spotlight: 2, step: 12 },
} as const satisfies Record<string, ListingLayout>;
