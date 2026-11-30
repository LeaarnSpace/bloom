import {
  AGE_BANDS,
  CITIES,
  FREQUENCIES,
  GROUP_SIZES,
  LISTING_FORMATS,
  PRICE_BASES,
  SEASONS,
  WEEKDAYS,
  isAgeBand,
  isCategory,
  type Listing,
  type ListingInput,
  type ListingSchedule,
  type Weekday,
} from "@bloom/core";
import { text } from "./form";

// Builds a ListingInput from the admin listing form (all of the provider app's
// add-listing steps on one page). Error keys are the form field names.
export type ListingFieldErrors = Record<string, string>;

export const LISTING_LIMITS = {
  title: { min: 3, max: 120 },
  description: { min: 10, max: 2000 },
  price: { max: 100_000_000_000 },
} as const;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const oneOf = <T extends string>(options: readonly T[], value: string): T | undefined =>
  options.find((o) => o === value);
const list = (raw: string) =>
  raw
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);

function lengthError(value: string, label: string, { min, max }: { min: number; max: number }) {
  return value.length < min || value.length > max ? `Enter ${label} (${min}–${max} characters).` : undefined;
}

function parseSchedule(formData: FormData, errors: ListingFieldErrors): ListingSchedule | undefined {
  const kind = text(formData, "scheduleKind");
  if (kind === "recurring") {
    const days = formData
      .getAll("days")
      .map(String)
      .filter((d): d is Weekday => !!oneOf(WEEKDAYS, d));
    const startTime = text(formData, "startTime");
    const endTime = text(formData, "endTime");
    const frequency = oneOf(FREQUENCIES, text(formData, "frequency"));
    const firstSession = text(formData, "firstSession");
    const lastSession = text(formData, "lastSession");
    if (days.length === 0) errors.days = "Choose at least one day.";
    if (!TIME.test(startTime) || !TIME.test(endTime) || endTime <= startTime)
      errors.startTime = "Enter a start and a later end time.";
    if (!frequency) errors.frequency = "Choose how often it runs.";
    if (!DATE.test(firstSession)) errors.firstSession = "Enter the first session date.";
    if (lastSession && (!DATE.test(lastSession) || lastSession < firstSession))
      errors.lastSession = "The last session must be on or after the first.";
    if (errors.days || errors.startTime || errors.frequency || errors.firstSession || errors.lastSession || !frequency)
      return undefined;
    return { kind, days, startTime, endTime, frequency, firstSession, lastSession: lastSession || undefined };
  }
  if (kind === "one_off") {
    const date = text(formData, "date");
    const startTime = text(formData, "oneOffStartTime");
    const durationMinutes = Number(text(formData, "durationMinutes"));
    if (!DATE.test(date)) errors.date = "Enter the date.";
    if (!TIME.test(startTime)) errors.oneOffStartTime = "Enter the start time.";
    if (!(Number.isInteger(durationMinutes) && durationMinutes > 0 && durationMinutes <= 24 * 60)) {
      errors.durationMinutes = "Enter the length in minutes.";
    }
    if (errors.date || errors.oneOffStartTime || errors.durationMinutes) return undefined;
    return { kind, date, startTime, durationMinutes };
  }
  return undefined;
}

// `existing` supplies what this form doesn't edit (uploaded cover, price list,
// extra costs) and the listing's own location.
export function parseListingInput(
  formData: FormData,
  existing?: Listing,
): { ok: true; input: ListingInput } | { ok: false; errors: ListingFieldErrors } {
  const errors: ListingFieldErrors = {};
  const set = (key: string, message: string | undefined) => {
    if (message) errors[key] = message;
  };

  const title = text(formData, "title");
  const description = text(formData, "description");
  const category = text(formData, "category");
  const city = CITIES.find((c) => c.name === text(formData, "city"));
  set("title", lengthError(title, "a title", LISTING_LIMITS.title));
  set("description", lengthError(description, "a description", LISTING_LIMITS.description));
  set("category", isCategory(category) ? undefined : "Choose a category.");
  set("city", city ? undefined : "Choose a city.");

  const area = text(formData, "area");
  if (area && city && !city.areas.includes(area)) errors.area = `Choose an area in ${city.name}.`;

  const websiteUrl = text(formData, "websiteUrl");
  const imageUrl = text(formData, "imageUrl");
  if (websiteUrl && !/^https?:\/\/\S+$/.test(websiteUrl))
    errors.websiteUrl = "Enter a full web address, or leave it empty.";
  if (imageUrl && !/^https:\/\/\S+$/.test(imageUrl))
    errors.imageUrl = "Enter a full https:// image address, or leave it empty.";

  const ageBands = formData.getAll("ageBands").map(String).filter(isAgeBand);
  const format = oneOf(LISTING_FORMATS, text(formData, "format"));
  const address = text(formData, "address");
  if (format === "venue" && !address) errors.address = "Enter the venue address.";
  const groupSize = text(formData, "groupSize");
  if (groupSize && !GROUP_SIZES.includes(groupSize)) errors.groupSize = "Choose a group size.";
  const season = text(formData, "season");
  if (season && !SEASONS.includes(season)) errors.season = "Choose a season.";

  const schedule = parseSchedule(formData, errors);

  const rawPrice = text(formData, "price").replace(/[,\s₦]/g, "");
  const amount = rawPrice ? Number(rawPrice) : undefined;
  if (amount !== undefined && !(Number.isInteger(amount) && amount >= 0 && amount <= LISTING_LIMITS.price.max)) {
    errors.price = "Enter the price as a whole number of naira, or leave it empty.";
  }
  const priceBasis = oneOf(PRICE_BASES, text(formData, "priceBasis"));
  if (amount !== undefined && !priceBasis) errors.priceBasis = "Say what the price covers.";

  if (Object.keys(errors).length > 0 || !city) return { ok: false, errors };
  return {
    ok: true,
    input: {
      // Fields this form doesn't edit are kept as they were.
      cover: existing?.cover,
      priceList: existing?.priceList,
      extraCosts: existing?.extraCosts,
      title,
      description,
      category,
      city: city.name,
      area: area || undefined,
      // Keep the listing's own location unless its city changed; otherwise use
      // the city centre until there is a map picker / geocoder.
      location: existing && existing.city === city.name ? existing.location : city.centre,
      tags: list(text(formData, "tags")),
      websiteUrl: websiteUrl || undefined,
      imageUrl: imageUrl || undefined,
      ageBands: AGE_BANDS.map((b) => b.id).filter((id) => ageBands.includes(id)),
      groupSize: groupSize || undefined,
      format,
      address: address || undefined,
      season: season || undefined,
      schedule,
      price: amount === undefined ? undefined : { amount, currency: "NGN" },
      priceBasis,
      inclusions: list(text(formData, "inclusions")),
    },
  };
}
