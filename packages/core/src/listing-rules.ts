import type { ListingInput } from "./domain";

// The add-listing flow, in order. Drafts can be saved at any step; a listing
// can only be submitted for review once every step is complete.
export const LISTING_STEPS = ["basics", "audience", "schedule", "price"] as const;
export type ListingStep = (typeof LISTING_STEPS)[number];

const complete: Record<ListingStep, (l: ListingInput) => boolean> = {
  basics: (l) => l.title.trim() !== "" && l.category !== "" && l.description.trim() !== "",
  audience: (l) => !!l.ageBands?.length && !!l.format && (l.format !== "venue" || !!l.address?.trim()),
  schedule: (l) => !!l.schedule,
  price: (l) => !!l.price && !!l.priceBasis,
};

export function isListingStepComplete(listing: ListingInput, step: ListingStep): boolean {
  return complete[step](listing);
}

export function missingListingSteps(listing: ListingInput): ListingStep[] {
  return LISTING_STEPS.filter((step) => !complete[step](listing));
}
