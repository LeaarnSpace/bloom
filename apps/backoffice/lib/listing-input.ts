import {
  AGE_BANDS,
  CATEGORIES,
  FREQUENCIES,
  chosenCategories,
  LISTING_FORMATS,
  PRICE_BASES,
  WEEKDAYS,
  formText as text,
  formTexts,
  isAgeBand,
  listingInputErrors,
  listingScheduleErrors,
  oneOf,
  parseNaira,
  stateCentre,
  type Listing,
  type ListingInput,
  type ListingSchedule,
  type ListingScheduleDraft,
  type Location,
  type Weekday,
} from "@bloom/core";
import { parseStateArea } from "./location-input";

// Builds a ListingInput from the admin listing form (all of the provider app's
// add-listing steps on one page). Error keys are the form field names. The
// rules themselves are core's, shared with the provider app.
export type ListingFieldErrors = Record<string, string>;

const SCHEDULE_FIELDS = new Set([
  "days",
  "startTime",
  "endTime",
  "frequency",
  "firstSession",
  "lastSession",
  "date",
  "oneOffStartTime",
  "durationMinutes",
]);

const list = (raw: string) =>
  raw
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);

// The schedule as typed, or undefined when no kind is chosen. Blank fields are
// required here; their format is checked with the rest of the listing.
function readSchedule(formData: FormData, errors: ListingFieldErrors): ListingScheduleDraft | undefined {
  const kind = text(formData, "scheduleKind");
  if (kind === "recurring") {
    const s = {
      kind,
      days: formTexts(formData, "days").filter((d): d is Weekday => !!oneOf(WEEKDAYS, d)),
      startTime: text(formData, "startTime"),
      endTime: text(formData, "endTime"),
      frequency: oneOf(FREQUENCIES, text(formData, "frequency")),
      firstSession: text(formData, "firstSession"),
      lastSession: text(formData, "lastSession") || undefined,
    } satisfies ListingScheduleDraft;
    if (!s.days.length) errors.days = "Choose at least one day.";
    if (!s.startTime) errors.startTime = "Enter the start time.";
    if (!s.endTime) errors.endTime = "Enter the end time.";
    if (!s.frequency) errors.frequency = "Choose how often it runs.";
    if (!s.firstSession) errors.firstSession = "Enter the first session date.";
    return s;
  }
  if (kind === "one_off") {
    const rawDuration = text(formData, "durationMinutes");
    const s = {
      kind,
      date: text(formData, "date"),
      startTime: text(formData, "oneOffStartTime"),
      durationMinutes: rawDuration ? Number(rawDuration) : undefined,
    } satisfies ListingScheduleDraft;
    if (!s.date) errors.date = "Enter the date.";
    if (!s.startTime) errors.oneOffStartTime = "Enter the start time.";
    if (s.durationMinutes === undefined) errors.durationMinutes = "Enter the length in minutes.";
    return s;
  }
  return undefined;
}

// `existing` supplies what this form doesn't edit (uploaded pictures, price list,
// extra costs) and the listing's own location.
export function parseListingInput(
  formData: FormData,
  locations: readonly Location[],
  existing?: Listing,
): { ok: true; input: ListingInput } | { ok: false; errors: ListingFieldErrors } {
  const { city, area, errors: placeErrors } = parseStateArea(formData, locations);
  const errors: ListingFieldErrors = { ...placeErrors };
  // The form posts category slugs; the listing keeps names.
  const slugs = formTexts(formData, "categories");
  const { category, categories } = chosenCategories(
    CATEGORIES.filter((c) => slugs.includes(c.slug)).map((c) => c.name),
  );
  if (!category) errors.categories = "Tick at least one category.";

  const format = oneOf(LISTING_FORMATS, text(formData, "format"));
  const address = text(formData, "address");
  if (format === "venue" && !address) errors.address = "Enter the venue address.";

  const draft = readSchedule(formData, errors);
  const scheduleErrors: ListingFieldErrors = draft ? { ...listingScheduleErrors(draft) } : {};
  // The one-off start time has its own field name on this form.
  if (draft?.kind === "one_off" && scheduleErrors.startTime) {
    scheduleErrors.oneOffStartTime = scheduleErrors.startTime;
    delete scheduleErrors.startTime;
  }
  const complete = draft && !Object.keys({ ...errors, ...scheduleErrors }).some((k) => SCHEDULE_FIELDS.has(k));

  const amount = parseNaira(text(formData, "price"));
  if (amount === null) errors.price = "Enter the price as a whole number of naira, or leave it empty.";
  const priceBasis = oneOf(PRICE_BASES, text(formData, "priceBasis"));
  if (amount !== undefined && amount !== null && !priceBasis) errors.priceBasis = "Say what the price covers.";

  const ageBands = formTexts(formData, "ageBands").filter(isAgeBand);
  const input: ListingInput = {
    // Fields this form doesn't edit are kept as they were.
    cover: existing?.cover,
    photos: existing?.photos,
    priceList: existing?.priceList,
    extraCosts: existing?.extraCosts,
    title: text(formData, "title"),
    description: text(formData, "description"),
    category,
    categories,
    city: city ?? "",
    area,
    // Keep the listing's own location unless its state changed; otherwise use
    // the state's middle until there is a map picker / geocoder.
    location: existing && existing.city === city ? existing.location : stateCentre(city ?? ""),
    tags: list(text(formData, "tags")),
    websiteUrl: text(formData, "websiteUrl") || undefined,
    imageUrl: text(formData, "imageUrl") || undefined,
    ageBands: AGE_BANDS.map((b) => b.id).filter((id) => ageBands.includes(id)),
    groupSize: text(formData, "groupSize") || undefined,
    format,
    address: address || undefined,
    season: text(formData, "season") || undefined,
    schedule: complete ? (draft as ListingSchedule) : undefined,
    price: typeof amount === "number" ? { amount, currency: "NGN" } : undefined,
    priceBasis,
    inclusions: list(text(formData, "inclusions")),
  };

  // Required answers above win over core's format messages.
  Object.assign(errors, { ...listingInputErrors(input), ...scheduleErrors, ...errors });
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, input };
}
