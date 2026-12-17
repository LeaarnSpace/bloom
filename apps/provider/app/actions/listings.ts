"use server";

import {
  FREQUENCIES,
  LISTING_FORMATS,
  LISTING_STEPS,
  PRICE_BASES,
  WEEKDAYS,
  formFile,
  formText as text,
  formTexts as texts,
  formValues,
  isAgeBand,
  listingInputErrors,
  listingPriceProblem,
  listingScheduleErrors,
  missingListingSteps,
  oneOf,
  parseNaira,
  type ExtraCost,
  type FormState,
  type Listing,
  type ListingInput,
  type ListingInputErrors,
  type ListingSchedule,
  type ListingScheduleDraft,
  type ListingStep,
  type Provider,
  type StoredFile,
  type Weekday,
  syncListingPictures,
  canPublish,
  chosenCategories,
  restrictedAccountMessage,
  stateCentre,
} from "@bloom/core";
import { refreshSite } from "@bloom/next-app/site-refresh";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseArea } from "@/lib/areas";
import { DEFAULT_STATE } from "@/lib/options";
import { blankListing } from "@/lib/listing-view";
import { requireProvider } from "@/lib/session";
import { CONTACT_EMAIL } from "@/lib/site";
import { removeUploads, storeUpload, type UploadKind } from "@/lib/uploads";
import { services } from "@/services";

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

// Parents only see approved listings, so only a change to one of those
// (as it was before) needs the site to look again.
function refreshIfPublic(before: Listing | null) {
  if (before?.status === "approved") refreshSite();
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

// A naira amount as typed; blank is no amount. The limit is core's.
function money(raw: string): { amount?: number; error?: string } {
  const amount = parseNaira(raw);
  if (amount === null) return { error: "Enter the price in naira, numbers only." };
  return amount === undefined ? {} : { amount, error: listingPriceProblem(amount) };
}

// Core's format checks for what this step sets. `rename` maps core's field
// names to this form's where they differ.
function check(
  patch: Partial<ListingInput>,
  errors: Errors,
  rename: Partial<Record<keyof ListingInputErrors, string>> = {},
) {
  for (const [key, message] of Object.entries(listingInputErrors(patch)) as [keyof ListingInputErrors, string][])
    errors[rename[key] ?? key] ??= message;
}

async function fileField(
  form: FormData,
  name: string,
  kind: UploadKind,
  errors: Errors,
  errorKey = name,
): Promise<StoredFile | undefined> {
  const upload = formFile(form, name);
  if (!upload) return undefined;
  const stored = await storeUpload(upload, kind);
  if (!stored.ok) {
    errors[errorKey] = stored.error;
    return undefined;
  }
  return stored.file;
}

// Step 1 (439:9797): title, categories, tags, description, website, cover.
async function parseBasics(form: FormData, current: ListingInput, intent: string): Promise<Parsed> {
  const errors: Errors = {};
  const required: Errors = {};
  const discard: StoredFile[] = [];
  const patch: Partial<ListingInput> = {
    tags: text(form, "tags")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    websiteUrl: text(form, "websiteUrl") || undefined,
  };

  // Blank required answers are reported as missing, not as a format problem.
  const title = text(form, "title");
  if (title) patch.title = title;
  else required.title = "Give the activity a title parents would search for.";
  // Every ticked category is saved, none included, as the form shows it.
  Object.assign(patch, chosenCategories(texts(form, "categories")));
  if (!patch.categories?.length) required.categories = "Tick at least one category.";
  const description = text(form, "description");
  if (description) patch.description = description;
  else required.description = "Describe what a child will do and gain.";
  check(patch, errors);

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

  const ageBands = texts(form, "ageBands").filter(isAgeBand);
  if (!ageBands.length) required.ageBands = "Choose at least one age band.";

  const format = oneOf(LISTING_FORMATS, text(form, "format"));
  if (!format) required.format = "Choose how the activity is delivered.";

  const address = text(form, "address");
  if (format === "venue" && !address)
    required.address = "Enter the venue address. Parents see it once you agree a trial.";

  const areaRaw = text(form, "area");
  const area = areaRaw ? await parseArea(areaRaw) : null;
  if (areaRaw && !area) errors.area = "Choose an area from the list.";
  else if (!area && format !== "online")
    required.area = format === "home" ? "Choose the area you cover." : "Choose the area the venue is in.";
  const city = area?.city ?? provider.city ?? DEFAULT_STATE;

  const patch: Partial<ListingInput> = {
    ageBands,
    groupSize: text(form, "groupSize") || undefined,
    format,
    address: format === "venue" ? address || undefined : undefined,
    city,
    area: area?.area,
    location: stateCentre(city),
    season: text(form, "season") || undefined,
  };
  check(patch, errors);
  return { patch, errors, required, discard: [] };
}

// Step 3 (439:9952 recurring / 439:10038 one-off). Any minute is allowed.
async function parseSchedule(form: FormData): Promise<Parsed> {
  const required: Errors = {};
  const kind = text(form, "scheduleKind");
  let draft: ListingScheduleDraft | undefined;

  if (kind === "recurring") {
    const s = {
      kind,
      days: texts(form, "days").filter((d): d is Weekday => !!oneOf(WEEKDAYS, d)),
      startTime: text(form, "startTime") || undefined,
      endTime: text(form, "endTime") || undefined,
      frequency: oneOf(FREQUENCIES, text(form, "frequency")),
      firstSession: text(form, "firstSession") || undefined,
      lastSession: text(form, "lastSession") || undefined,
    } satisfies ListingScheduleDraft;
    if (!s.days.length) required.days = "Choose the days it runs.";
    if (!s.startTime) required.startTime = "Choose a start time.";
    if (!s.endTime) required.endTime = "Choose an end time.";
    if (!s.frequency) required.frequency = "Choose how often it runs.";
    if (!s.firstSession) required.firstSession = "Choose the first session date.";
    draft = s;
  } else if (kind === "one_off") {
    const duration = text(form, "durationMinutes");
    const s = {
      kind,
      date: text(form, "date") || undefined,
      startTime: text(form, "oneOffStart") || undefined,
      durationMinutes: duration ? Number(duration) : undefined,
    } satisfies ListingScheduleDraft;
    if (!s.date) required.date = "Choose the date.";
    if (!s.startTime) required.oneOffStart = "Choose a start time.";
    if (s.durationMinutes === undefined) required.durationMinutes = "Choose how long it lasts.";
    draft = s;
  } else {
    required.scheduleKind = "Choose recurring or one-off.";
  }

  const errors: Errors = {};
  if (draft) {
    const problems = listingScheduleErrors(draft);
    for (const [key, message] of Object.entries(problems))
      errors[draft.kind === "one_off" && key === "startTime" ? "oneOffStart" : key] = message;
  }
  // A half-finished schedule isn't stored; the form keeps what was typed.
  const complete = draft && !Object.keys(errors).length && !Object.keys(required).length;
  return { patch: complete ? { schedule: draft as ListingSchedule } : {}, errors, required, discard: [] };
}

// Step 4 (439:10112): price, inclusions, extra costs, price list.
async function parsePrice(form: FormData, current: ListingInput, intent: string): Promise<Parsed> {
  const errors: Errors = {};
  const required: Errors = {};
  const patch: Partial<ListingInput> = {};

  const basisRaw = text(form, "priceBasis");
  const basis = oneOf(PRICE_BASES, basisRaw);
  if (!basisRaw) required.priceBasis = "Choose what the price covers.";
  else if (!basis) errors.priceBasis = "Choose a price basis from the list.";
  else patch.priceBasis = basis;

  const price = money(text(form, "price"));
  if (price.error) errors.price = price.error;
  else if (price.amount === undefined) required.price = "Enter the full price in naira.";
  else patch.price = { amount: price.amount, currency: "NGN" };

  // Selected chips are checkboxes; unticking one removes it.
  const inclusions = texts(form, "inclusions");
  const added = text(form, "newInclusion");
  if (added && !inclusions.includes(added)) inclusions.push(added);
  patch.inclusions = inclusions;

  const removeExtra = intent.startsWith("remove-extra:") ? Number(intent.slice("remove-extra:".length)) : -1;
  const extras: ExtraCost[] = (current.extraCosts ?? []).filter((_, i) => i !== removeExtra);
  const extraLabel = text(form, "extraLabel");
  const extraAmount = money(text(form, "extraAmount"));
  if (extraLabel || text(form, "extraAmount")) {
    if (!extraLabel) errors.extra = "Say what the extra cost is for.";
    else if (extraAmount.error) errors.extra = extraAmount.error;
    else extras.push({ label: extraLabel, amount: { amount: extraAmount.amount ?? 0, currency: "NGN" } });
  }
  patch.extraCosts = extras;
  check(patch, errors, { inclusions: "newInclusion", extraCosts: "extra" });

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
  const { user, provider } = await requireProvider();
  const existing = id ? await ownListing(provider, id) : null;
  if (id && !existing) redirect("/listings");
  // Saving a submitted listing sends it back for review, which restricted accounts can't do.
  if (existing && existing.status !== "draft" && !canPublish(user))
    return { message: restrictedAccountMessage(CONTACT_EMAIL), values: formValues(form) };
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
    return { errors, message: "Check the highlighted fields.", values: formValues(form) };
  }

  const input: ListingInput = { ...current, ...parsed.patch };
  const saved = existing
    ? await services.listings.update(existing.id, input)
    : await services.listings.createDraft(provider.id, input);
  if (!saved) redirect("/listings");
  // An edit sends an approved listing back for review, so its cover comes off the public site.
  await Promise.all([removeUploads(parsed.discard), syncListingPictures(services, saved)]);
  refreshIfPublic(existing);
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
  const { user, provider } = await requireProvider();
  const listing = await ownListing(provider, id);
  if (!listing) redirect("/listings");
  // Restricted accounts can't send listings for review (the layout says why).
  if (!canPublish(user)) redirect(`/listings/${id}/preview`);
  const missing = missingListingSteps(listing);
  if (missing.length) redirect(`/listings/${id}/${missing[0]}`);
  await services.listings.submit(id);
  refreshIfPublic(listing);
  revalidatePath("/listings", "layout");
  redirect(`/listings/${id}/submitted`);
}

export async function setListingPaused(id: string, paused: boolean): Promise<void> {
  const { provider } = await requireProvider();
  const listing = await ownListing(provider, id);
  if (listing?.status === "approved") {
    const saved = await services.listings.setPaused(id, paused);
    if (saved) await syncListingPictures(services, saved);
    refreshSite();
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
    refreshIfPublic(listing);
  }
  revalidatePath("/listings", "layout");
  redirect("/listings?deleted=1");
}
