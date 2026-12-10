import {
  EVENT_GENRES,
  EVENT_DAY_SETS,
  EVENT_PRICE_PER_DEFAULT,
  EVENT_REPEATS,
  EVENT_TIERS,
  EVENT_TYPES,
  eventInputErrors,
  isNigerianState,
  tidyAreaName,
  normalizeEmail,
  oneOf,
  parseNaira,
  formText as text,
  withTierPrices,
  type EventInput,
  type EventPriceTier,
} from "@bloom/core";

// Reads the back-office event form. Shape checks happen here; the rules every
// source shares (times, ages, prices, place) come from core's eventInputErrors.

export interface EventForm {
  input: EventInput;
  submitterEmail?: string;
  sourceUrl?: string;
}

const optional = (formData: FormData, name: string) => text(formData, name) || undefined;
const lines = (formData: FormData, name: string) =>
  text(formData, name)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

// Whole numbers ("7,500", "₦7500"); "" is missing, anything unreadable is NaN (caught by the rules).
function whole(raw: string): number | undefined {
  const n = parseNaira(raw);
  return n === null ? NaN : n;
}
const number = (formData: FormData, name: string) => whole(text(formData, name));

// "weekdays" / "weekends" → those days; anything else (every day) → none.
const daysFrom = (value: string): number[] | undefined =>
  value in EVENT_DAY_SETS ? [...EVENT_DAY_SETS[value as keyof typeof EVENT_DAY_SETS]] : undefined;

const GENRES = EVENT_GENRES.flatMap((g) => g.genres as readonly string[]);

export function parseEventForm(
  formData: FormData,
): { ok: true; form: EventForm } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const type = oneOf(EVENT_TYPES, text(formData, "type"));
  if (!type) errors.type = "Choose the kind of event.";
  const repeats = oneOf(EVENT_REPEATS, text(formData, "repeats")) ?? "none";
  const tier = oneOf(EVENT_TIERS, text(formData, "tier")) ?? "free";
  const genre = text(formData, "genre");
  if (genre && !GENRES.includes(genre)) errors.genre = "Choose a genre from the list.";
  const state = optional(formData, "state");
  if (state && !isNigerianState(state)) errors.state = "Choose a state from the list.";
  const online = formData.get("online") === "on";

  const ageMin = number(formData, "ageMin");
  const ageMax = number(formData, "ageMax");
  const tiered = formData.get("tiered") === "on";
  const tiers = tiered ? parseTiers(text(formData, "priceTiers")) : undefined;
  if (tiers && !tiers.ok) errors.priceTiers = tiers.error;
  const price = tiered ? 0 : number(formData, "price");
  if (ageMin === undefined) errors.ageMin = "Enter the youngest age.";
  if (ageMax === undefined) errors.ageMax = "Enter the oldest age.";
  if (price === undefined) errors.price = "Enter the price in naira, or 0 for free.";
  else if (Number.isNaN(price)) errors.price = "Enter the price as a number.";

  const rawEmail = text(formData, "submitterEmail");
  const submitterEmail = rawEmail ? normalizeEmail(rawEmail) : undefined;
  if (submitterEmail === null) errors.submitterEmail = "Enter a valid email address, or leave it empty.";
  const sourceUrl = optional(formData, "sourceUrl");
  if (sourceUrl && !/^https?:\/\/\S+$/.test(sourceUrl)) errors.sourceUrl = "Use a full link, starting https://.";

  // With tiers, the price is the cheapest tier's (withTierPrices).
  const input: EventInput = withTierPrices({
    title: text(formData, "title"),
    organiserName: text(formData, "organiserName"),
    type: type ?? "one_off",
    genre: (genre || undefined) as EventInput["genre"],
    summary: text(formData, "summary"),
    description: optional(formData, "description"),
    startDate: text(formData, "startDate"),
    startTime: text(formData, "startTime"),
    endTime: text(formData, "endTime"),
    timeZone: "Africa/Lagos",
    repeats,
    repeatUntil: repeats === "none" ? undefined : optional(formData, "repeatUntil"),
    days: repeats === "daily" ? daysFrom(text(formData, "days")) : undefined,
    online,
    venueName: online ? undefined : optional(formData, "venueName"),
    venueAddress: online ? undefined : optional(formData, "venueAddress"),
    state: online ? undefined : state,
    area: online ? undefined : tidyAreaName(text(formData, "area")) || undefined,
    ageMin: ageMin ?? 0,
    ageMax: ageMax ?? 0,
    price: price ?? 0,
    originalPrice: tiered ? undefined : number(formData, "originalPrice"),
    priceTiers: tiers?.ok ? tiers.tiers : undefined,
    tier,
    slotsLeft: number(formData, "slotsLeft"),
    language: optional(formData, "language"),
    attendanceNote: optional(formData, "attendanceNote"),
    whatToBring: lines(formData, "whatToBring"),
    safetyPoints: lines(formData, "safetyPoints"),
    arrivalNotes: optional(formData, "arrivalNotes"),
    notes: optional(formData, "notes"),
    websiteUrl: optional(formData, "websiteUrl"),
    imageUrl: optional(formData, "imageUrl"),
    pageImageUrl: optional(formData, "pageImageUrl"),
  });

  // Field-level messages from this form win over the shared rules for the same field.
  const all = { ...eventInputErrors(input), ...errors };
  if (Object.keys(all).length) return { ok: false, errors: all as Record<string, string> };
  return { ok: true, form: { input, submitterEmail: submitterEmail ?? undefined, sourceUrl } };
}

// The tier rows sent by PriceTiersField as JSON. Rows left completely empty
// are skipped; the shared rules (eventInputErrors) check the rest.
function parseTiers(raw: string): { ok: true; tiers: EventPriceTier[] } | { ok: false; error: string } {
  let rows: unknown;
  try {
    rows = JSON.parse(raw || "[]");
  } catch {
    return { ok: false, error: "The prices couldn’t be read. Try again." };
  }
  if (!Array.isArray(rows)) return { ok: false, error: "The prices couldn’t be read. Try again." };
  const amount = (v: unknown) => whole(String(v ?? ""));
  const tiers: EventPriceTier[] = [];
  for (const row of rows as Record<string, unknown>[]) {
    const name = String(row.name ?? "").trim();
    const price = amount(row.price);
    const originalPrice = amount(row.originalPrice);
    const per = String(row.per ?? "").trim();
    if (!name && price === undefined && originalPrice === undefined && !per) continue;
    if (price === undefined || Number.isNaN(price) || (originalPrice !== undefined && Number.isNaN(originalPrice)))
      return { ok: false, error: `Enter a price in naira for ${name || "each row"}, or 0 for free.` };
    tiers.push({
      name,
      price,
      ...(originalPrice !== undefined && { originalPrice }),
      // "child" is the default, so it isn't stored.
      ...(per && per.toLowerCase() !== EVENT_PRICE_PER_DEFAULT && { per }),
    });
  }
  if (tiers.length < 2) return { ok: false, error: "Add at least two prices, or untick “More than one price”." };
  return { ok: true, tiers };
}
