import { FREQUENCIES, GROUP_SIZES, SEASONS, isCategory, listingCategories } from "./catalog";
import type { ExtraCost, ListingInput, ListingSchedule } from "./domain";
import { isClockTime, isDateString, isWebAddress, lengthProblem } from "./field-rules";

// The add-listing flow, in order. Drafts can be saved at any step; a listing
// can only be submitted for review once every step is complete.
export const LISTING_STEPS = ["basics", "audience", "schedule", "price"] as const;
export type ListingStep = (typeof LISTING_STEPS)[number];

// A cover, unless the listing has a picture address instead (back-office
// listings, which have no uploads).
export const hasListingCover = (l: ListingInput): boolean => !!l.cover || !!l.imageUrl;

const complete: Record<ListingStep, (l: ListingInput) => boolean> = {
  basics: (l) =>
    l.title.trim() !== "" && listingCategories(l).length > 0 && l.description.trim() !== "" && hasListingCover(l),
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

// Limits for every way a listing is saved (provider app, back office).
export const LISTING_LIMITS = {
  title: { min: 3, max: 120 },
  description: { min: 10, max: 2000 },
  price: { max: 100_000_000_000 },
  tags: { count: 5, length: 30 },
  address: { max: 160 },
  inclusions: { count: 12, length: 60 },
  extraCosts: { count: 8, label: 80 },
  durationMinutes: { max: 24 * 60 },
  // Photos besides the cover.
  photos: 5,
} as const;

type Recurring = Extract<ListingSchedule, { kind: "recurring" }>;
type OneOff = Extract<ListingSchedule, { kind: "one_off" }>;

/** A schedule as typed so far: any field may still be missing. */
export type ListingScheduleDraft =
  ({ kind: "recurring" } & Partial<Omit<Recurring, "kind">>) | ({ kind: "one_off" } & Partial<Omit<OneOff, "kind">>);

export type ListingScheduleField = Exclude<keyof Recurring | keyof OneOff, "kind">;

/** One message per field that's wrong. Schedule problems use the schedule's own field names. */
export type ListingInputErrors = Partial<
  Record<Exclude<keyof ListingInput, "schedule"> | ListingScheduleField, string>
>;

const isWholeNaira = (amount: number, max = LISTING_LIMITS.price.max) =>
  Number.isInteger(amount) && amount >= 0 && amount <= max;

/** Price message for a whole-naira amount, or undefined when it's fine. */
export function listingPriceProblem(amount: number): string | undefined {
  return isWholeNaira(amount) ? undefined : "Enter the price as a whole number of naira.";
}

/**
 * Problems with the schedule fields that are filled in. Missing fields aren't
 * reported: what is required (and when) is up to each form.
 */
export function listingScheduleErrors(s: ListingScheduleDraft): ListingInputErrors {
  const e: ListingInputErrors = {};
  if (s.startTime !== undefined && !isClockTime(s.startTime)) e.startTime = "Enter a start time, like 09:30.";
  if (s.kind === "recurring") {
    if (s.days !== undefined && !s.days.length) e.days = "Choose the days it runs.";
    if (s.endTime !== undefined) {
      if (!isClockTime(s.endTime)) e.endTime = "Enter an end time, like 11:00.";
      else if (s.startTime && !e.startTime && s.endTime <= s.startTime) e.endTime = "End after the start time.";
    }
    if (s.frequency !== undefined && !FREQUENCIES.includes(s.frequency))
      e.frequency = "Choose how often it runs from the list.";
    if (s.firstSession !== undefined && !isDateString(s.firstSession)) e.firstSession = "Enter a valid date.";
    if (s.lastSession !== undefined) {
      if (!isDateString(s.lastSession)) e.lastSession = "Enter a valid date.";
      else if (s.firstSession && !e.firstSession && s.lastSession < s.firstSession)
        e.lastSession = "The last session can’t be before the first.";
    }
  } else {
    if (s.date !== undefined && !isDateString(s.date)) e.date = "Enter a valid date.";
    const d = s.durationMinutes;
    if (d !== undefined && !(Number.isInteger(d) && d > 0 && d <= LISTING_LIMITS.durationMinutes.max))
      e.durationMinutes = "Enter how long it lasts, up to 24 hours.";
  }
  return e;
}

function extraCostsProblem(extras: ExtraCost[]): string | undefined {
  const { count, label } = LISTING_LIMITS.extraCosts;
  if (extras.length > count) return `List up to ${count} extra costs.`;
  if (extras.some((x) => !x.label.trim())) return "Say what each extra cost is for.";
  if (extras.some((x) => x.label.length > label)) return `Keep each description under ${label} characters.`;
  if (extras.some((x) => !isWholeNaira(x.amount.amount))) return "Enter each amount as a whole number of naira.";
  return undefined;
}

/**
 * Problems with the listing fields that are present (undefined fields are
 * skipped, so a draft can be checked step by step). Empty strings are checked,
 * so a required title or description that is blank fails its length rule.
 */
export function listingInputErrors(input: Partial<ListingInput>): ListingInputErrors {
  const e: ListingInputErrors = {};
  const L = LISTING_LIMITS;
  const set = (key: keyof ListingInputErrors, message: string | undefined) => {
    if (message) e[key] = message;
  };

  if (input.title !== undefined) set("title", lengthProblem(input.title, "a title", L.title));
  if (input.description !== undefined)
    set("description", lengthProblem(input.description, "a description", L.description));
  if (input.category && !isCategory(input.category)) e.category = "Choose a category from the list.";
  if (input.categories?.some((c) => !isCategory(c))) e.categories = "Choose categories from the list.";
  if (input.tags) {
    if (input.tags.length > L.tags.count) e.tags = `Use up to ${L.tags.count} tags.`;
    else if (input.tags.some((t) => t.length > L.tags.length))
      e.tags = `Keep each tag under ${L.tags.length} characters.`;
  }
  if (input.websiteUrl && !isWebAddress(input.websiteUrl))
    e.websiteUrl = "Enter a full web address starting with https://, or leave it empty.";
  if (input.imageUrl && !/^https:\/\/\S+$/.test(input.imageUrl))
    e.imageUrl = "Enter a full https:// image address, or leave it empty.";

  if (input.address !== undefined && input.address.length > L.address.max)
    e.address = `Keep the address under ${L.address.max} characters.`;
  if (input.groupSize !== undefined && !GROUP_SIZES.includes(input.groupSize))
    e.groupSize = "Choose a group size from the list.";
  if (input.season !== undefined && !SEASONS.includes(input.season)) e.season = "Choose a season from the list.";
  if (input.schedule) Object.assign(e, listingScheduleErrors(input.schedule));

  if (input.price) set("price", listingPriceProblem(input.price.amount));
  if (input.inclusions) {
    if (input.inclusions.length > L.inclusions.count) e.inclusions = `List up to ${L.inclusions.count} items.`;
    else if (input.inclusions.some((i) => i.length > L.inclusions.length))
      e.inclusions = `Keep each item under ${L.inclusions.length} characters.`;
  }
  if (input.extraCosts) set("extraCosts", extraCostsProblem(input.extraCosts));
  return e;
}
