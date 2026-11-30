"use server";

import {
  CITIES,
  FREQUENCIES,
  GROUP_SIZES,
  LISTING_FORMATS,
  LISTING_STEPS,
  PRICE_BASES,
  SEASONS,
  WEEKDAYS,
  isAgeBand,
  isCategory,
  missingListingSteps,
  type ExtraCost,
  type Frequency,
  type Listing,
  type ListingFormat,
  type ListingInput,
  type ListingSchedule,
  type ListingStep,
  type PriceBasis,
  type Provider,
  type StoredFile,
  type Weekday,
  syncListingPictures,
} from "@bloom/core";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { file, normaliseUrl, text, texts, valuesOf, type FormState } from "@/lib/forms";
import { DURATIONS, parseArea } from "@/lib/options";
import { blankListing } from "@/lib/listing-view";
import { requireProvider } from "@/lib/session";
import { removeUploads, storeUpload, type UploadKind } from "@/lib/uploads";
import { services } from "@/services";

const MAX_INCLUSIONS = 12;
const MAX_EXTRAS = 8;
const MAX_PRICE = 10_000_000;

type Errors = Record<string, string>;

interface Parsed {
  patch: Partial<ListingInput>;
  // Format problems: always block saving.
  errors: Errors;
  // Missing required answers: only block "Save and continue".
  required: Errors;
  // Uploaded files that replaced or removed an earlier one.
  discard: StoredFile[];
}

// Loads one of the signed-in provider's listings; anything else is "not found".
async function ownListing(provider: Provider, id: string): Promise<Listing | null> {
  const listing = await services.listings.getById(id);
  return listing && listing.providerId === provider.id ? listing : null;
}

function inputOf(l: Listing): ListingInput {
  const {
    id: _id,
    providerId: _p,
    status: _s,
    reviewNote: _r,
    pausedAt: _pa,
    rating: _ra,
    createdAt: _c,
    updatedAt: _u,
    ...input
  } = l;
  return input;
}

function money(raw: string): { amount?: number; error?: string } {
  if (!raw) return {};
  const cleaned = raw.replace(/[₦,\s]/g, "");
  if (!/^\d+$/.test(cleaned)) return { error: "Enter the price in naira, numbers only." };
  const amount = Number(cleaned);
  if (amount > MAX_PRICE) return { error: "That price looks too high. Check the number." };
  return { amount };
}

async function fileField(
  form: FormData,
  name: string,
  kind: UploadKind,
  errors: Errors,
  errorKey = name,
): Promise<StoredFile | undefined> {
  const upload = file(form, name);
  if (!upload) return undefined;
  const stored = await storeUpload(upload, kind);
  if (!stored.ok) {
    errors[errorKey] = stored.error;
    return undefined;
  }
  return stored.file;
}

// Step 1 (439:9797): title, category, tags, description, website, cover.
async function parseBasics(form: FormData, current: ListingInput, intent: string): Promise<Parsed> {
  const errors: Errors = {};
  const required: Errors = {};
  const patch: Partial<ListingInput> = {};
  const discard: StoredFile[] = [];

  const title = text(form, "title");
  if (title.length > 80) errors.title = "Keep the title under 80 characters.";
  else if (!title) required.title = "Give the activity a title parents would search for.";
  else patch.title = title;

  const category = text(form, "category");
  if (category && !isCategory(category)) errors.category = "Choose a category from the list.";
  else if (!category) required.category = "Choose the category that fits best.";
  else patch.category = category;

  const tags = text(form, "tags")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  if (tags.length > 5) errors.tags = "Use up to 5 tags.";
  else if (tags.some((t) => t.length > 30)) errors.tags = "Keep each tag under 30 characters.";
  else patch.tags = tags;

  const description = text(form, "description");
  if (description.length > 1000) errors.description = "Keep the description under 1,000 characters.";
  else if (!description) required.description = "Describe what a child will do and gain.";
  else patch.description = description;

  const site = text(form, "websiteUrl");
  if (site) {
    const url = normaliseUrl(site);
    if (!url) errors.websiteUrl = "Enter a full web address, like https://yourprogramme.com/camp.";
    else patch.websiteUrl = url;
  } else patch.websiteUrl = undefined;

  const cover = await fileField(form, "cover", "cover", errors);
  if (cover) {
    patch.cover = cover;
    if (current.cover) discard.push(current.cover);
  } else if (intent === "remove-cover" && current.cover) {
    patch.cover = undefined;
    discard.push(current.cover);
  }
  return { patch, errors, required, discard };
}

// Step 2 (439:9867): ages, group size, delivery format, location, season.
async function parseAudience(form: FormData, provider: Provider): Promise<Parsed> {
  const errors: Errors = {};
  const required: Errors = {};
  const patch: Partial<ListingInput> = {};

  const ageBands = texts(form, "ageBands").filter(isAgeBand);
  if (!ageBands.length) required.ageBands = "Choose at least one age band.";
  patch.ageBands = ageBands;

  const groupSize = text(form, "groupSize");
  if (groupSize && !GROUP_SIZES.includes(groupSize)) errors.groupSize = "Choose a group size from the list.";
  else patch.groupSize = groupSize || undefined;

  const format = text(form, "format") as ListingFormat;
  if (!LISTING_FORMATS.includes(format)) required.format = "Choose how the activity is delivered.";
  else patch.format = format;

  const address = text(form, "address");
  if (address.length > 160) errors.address = "Keep the address under 160 characters.";
  else if (format === "venue" && !address)
    required.address = "Enter the venue address. Parents see it once you agree a trial.";
  patch.address = format === "venue" ? address || undefined : undefined;

  const areaRaw = text(form, "area");
  const area = areaRaw ? parseArea(areaRaw) : null;
  if (areaRaw && !area) errors.area = "Choose an area from the list.";
  else if (!area && format !== "online")
    required.area = format === "home" ? "Choose the area you cover." : "Choose the area the venue is in.";
  const city = area?.city ?? provider.city ?? CITIES[0]!.name;
  patch.city = city;
  patch.area = area?.area;
  patch.location = CITIES.find((c) => c.name === city)?.centre ?? CITIES[0]!.centre;

  const season = text(form, "season");
  if (season && !SEASONS.includes(season)) errors.season = "Choose a season from the list.";
  else patch.season = season || undefined;

  return { patch, errors, required, discard: [] };
}

const TIME = /^([01]\d|2[0-3]):[03]0$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function isDay(v: string): boolean {
  return DAY.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`));
}

// Step 3 (439:9952 recurring / 439:10038 one-off).
async function parseSchedule(form: FormData): Promise<Parsed> {
  const errors: Errors = {};
  const required: Errors = {};
  const kind = text(form, "scheduleKind");
  let schedule: ListingSchedule | undefined;

  if (kind === "recurring") {
    const days = texts(form, "days").filter((d): d is Weekday => (WEEKDAYS as readonly string[]).includes(d));
    const startTime = text(form, "startTime");
    const endTime = text(form, "endTime");
    const frequency = text(form, "frequency") as Frequency;
    const firstSession = text(form, "firstSession");
    const lastSession = text(form, "lastSession");
    if (!days.length) required.days = "Choose the days it runs.";
    if (!startTime) required.startTime = "Choose a start time.";
    else if (!TIME.test(startTime)) errors.startTime = "Choose a start time from the list.";
    if (!endTime) required.endTime = "Choose an end time.";
    else if (!TIME.test(endTime)) errors.endTime = "Choose an end time from the list.";
    else if (startTime && endTime <= startTime) errors.endTime = "End after the start time.";
    if (!frequency) required.frequency = "Choose how often it runs.";
    else if (!FREQUENCIES.includes(frequency)) errors.frequency = "Choose a frequency from the list.";
    if (!firstSession) required.firstSession = "Choose the first session date.";
    else if (!isDay(firstSession)) errors.firstSession = "Enter a valid date.";
    if (lastSession && !isDay(lastSession)) errors.lastSession = "Enter a valid date.";
    else if (lastSession && firstSession && lastSession < firstSession)
      errors.lastSession = "The last session can’t be before the first.";
    if (!Object.keys(errors).length && !Object.keys(required).length) {
      schedule = { kind, days, startTime, endTime, frequency, firstSession, lastSession: lastSession || undefined };
    }
  } else if (kind === "one_off") {
    const date = text(form, "date");
    const startTime = text(form, "oneOffStart");
    const duration = Number(text(form, "durationMinutes"));
    if (!date) required.date = "Choose the date.";
    else if (!isDay(date)) errors.date = "Enter a valid date.";
    if (!startTime) required.oneOffStart = "Choose a start time.";
    else if (!TIME.test(startTime)) errors.oneOffStart = "Choose a start time from the list.";
    if (!text(form, "durationMinutes")) required.durationMinutes = "Choose how long it lasts.";
    else if (!DURATIONS.includes(duration)) errors.durationMinutes = "Choose a duration from the list.";
    if (!Object.keys(errors).length && !Object.keys(required).length) {
      schedule = { kind, date, startTime, durationMinutes: duration };
    }
  } else {
    required.scheduleKind = "Choose recurring or one-off.";
  }
  // A half-finished schedule isn't stored; the form keeps what was typed.
  return { patch: schedule ? { schedule } : {}, errors, required, discard: [] };
}

// Step 4 (439:10112): price, inclusions, extra costs, price list.
async function parsePrice(form: FormData, current: ListingInput, intent: string): Promise<Parsed> {
  const errors: Errors = {};
  const required: Errors = {};
  const patch: Partial<ListingInput> = {};

  const basis = text(form, "priceBasis") as PriceBasis;
  if (!basis) required.priceBasis = "Choose what the price covers.";
  else if (!PRICE_BASES.includes(basis)) errors.priceBasis = "Choose a price basis from the list.";
  else patch.priceBasis = basis;

  const price = money(text(form, "price"));
  if (price.error) errors.price = price.error;
  else if (price.amount === undefined) required.price = "Enter the full price in naira.";
  else patch.price = { amount: price.amount, currency: "NGN" };

  // Selected chips are checkboxes; unticking one removes it.
  const inclusions = texts(form, "inclusions");
  const added = text(form, "newInclusion");
  if (added.length > 60) errors.newInclusion = "Keep each item under 60 characters.";
  else if (added && !inclusions.includes(added)) inclusions.push(added);
  if (inclusions.length > MAX_INCLUSIONS) errors.newInclusion = `List up to ${MAX_INCLUSIONS} items.`;
  else patch.inclusions = inclusions;

  const removeExtra = intent.startsWith("remove-extra:") ? Number(intent.slice("remove-extra:".length)) : -1;
  const extras: ExtraCost[] = (current.extraCosts ?? []).filter((_, i) => i !== removeExtra);
  const extraLabel = text(form, "extraLabel");
  const extraAmount = money(text(form, "extraAmount"));
  if (extraLabel || text(form, "extraAmount")) {
    if (!extraLabel) errors.extra = "Say what the extra cost is for.";
    else if (extraLabel.length > 80) errors.extra = "Keep the description under 80 characters.";
    else if (extraAmount.error) errors.extra = extraAmount.error;
    else if (extras.length >= MAX_EXTRAS) errors.extra = `List up to ${MAX_EXTRAS} extra costs.`;
    else extras.push({ label: extraLabel, amount: { amount: extraAmount.amount ?? 0, currency: "NGN" } });
  }
  patch.extraCosts = extras;

  // Old price lists are kept: they may already be attached in enquiry chats.
  const priceList = await fileField(form, "priceList", "document", errors);
  if (priceList) patch.priceList = priceList;
  else if (intent === "remove-price-list") patch.priceList = undefined;
  return { patch, errors, required, discard: [] };
}

function nextPath(id: string, step: ListingStep, direction: 1 | -1): string {
  const i = LISTING_STEPS.indexOf(step) + direction;
  return `/listings/${id}/${LISTING_STEPS[i] ?? (direction === 1 ? "preview" : "basics")}`;
}

// One action for every add-listing step. Intents: "continue", "back",
// "draft" (Save as draft), and in-place saves ("stay", "add-*", "remove-*")
// that return to the same step. Drafts can be saved with gaps; continuing
// needs the step complete.
export async function saveListingStep(
  step: ListingStep,
  id: string | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const { provider } = await requireProvider();
  const existing = id ? await ownListing(provider, id) : null;
  if (id && !existing) redirect("/listings");
  const intent = text(form, "intent") || "stay";

  const current = existing ? inputOf(existing) : blankListing(provider);

  const parsed =
    step === "basics"
      ? await parseBasics(form, current, intent)
      : step === "audience"
        ? await parseAudience(form, provider)
        : step === "schedule"
          ? await parseSchedule(form)
          : await parsePrice(form, current, intent);

  const errors = intent === "continue" ? { ...parsed.required, ...parsed.errors } : parsed.errors;
  if (Object.keys(errors).length) {
    // Keep anything that uploaded fine before reporting the rest.
    return { errors, message: "Check the highlighted fields.", values: valuesOf(form) };
  }

  const input: ListingInput = { ...current, ...parsed.patch };
  const saved = existing
    ? await services.listings.update(existing.id, input)
    : await services.listings.createDraft(provider.id, input);
  if (!saved) redirect("/listings");
  // An edit sends an approved listing back for review, so its cover comes off the public site.
  await Promise.all([removeUploads(parsed.discard), syncListingPictures(services, saved)]);
  revalidatePath("/listings", "layout");

  if (intent === "continue") redirect(nextPath(saved.id, step, 1));
  if (intent === "back") redirect(nextPath(saved.id, step, -1));
  if (intent === "draft") redirect(`/listings/${saved.id}/saved`);
  // A new listing gets its id on first save; move to its own URL.
  if (!existing) redirect(`/listings/${saved.id}/${step}`);
  return { savedAt: Date.now() };
}

// "Publish listing" (439:10260): sends a finished draft (or a rejected
// listing) to the review queue. Admins approve it before parents see it.
export async function submitListing(id: string): Promise<void> {
  const { provider } = await requireProvider();
  const listing = await ownListing(provider, id);
  if (!listing) redirect("/listings");
  const missing = missingListingSteps(listing);
  if (missing.length) redirect(`/listings/${id}/${missing[0]}`);
  await services.listings.submit(id);
  revalidatePath("/listings", "layout");
  redirect(`/listings/${id}/submitted`);
}

export async function setListingPaused(id: string, paused: boolean): Promise<void> {
  const { provider } = await requireProvider();
  const listing = await ownListing(provider, id);
  if (listing?.status === "approved") {
    const saved = await services.listings.setPaused(id, paused);
    if (saved) await syncListingPictures(services, saved);
  }
  revalidatePath("/listings", "layout");
}

export async function deleteListing(id: string): Promise<void> {
  const { provider } = await requireProvider();
  const listing = await ownListing(provider, id);
  if (listing) {
    await services.listings.remove(id);
    // The price list stays: enquiry chats may link to it.
    await removeUploads([listing.cover]);
  }
  revalidatePath("/listings", "layout");
  redirect("/listings?deleted=1");
}
