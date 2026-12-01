import {
  EVENT_GENRES,
  EVENT_DAY_SETS,
  EVENT_REPEATS,
  EVENT_STATES,
  EVENT_TIERS,
  EVENT_TYPES,
  eventInputErrors,
  normalizeEmail,
  type EventInput,
} from "@bloom/core";
import { text } from "./form";

// Reads the back-office event form. Shape checks happen here; the rules every
// source shares (times, ages, prices, place) come from core's eventInputErrors.

export interface EventForm {
  input: EventInput;
  submitterEmail?: string;
  sourceUrl?: string;
}

const optional = (formData: FormData, name: string) => text(formData, name) || undefined;
const oneOf = <T extends string>(value: string, allowed: readonly T[]) => allowed.find((a) => a === value);
const lines = (formData: FormData, name: string) =>
  text(formData, name)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

// Whole numbers only; "" is missing, anything else unreadable is NaN (caught by the rules).
function number(formData: FormData, name: string): number | undefined {
  const raw = text(formData, name).replace(/[₦,\s]/g, "");
  return raw === "" ? undefined : Number(raw);
}

// "weekdays" / "weekends" → those days; anything else (every day) → none.
const daysFrom = (value: string): number[] | undefined =>
  value in EVENT_DAY_SETS ? [...EVENT_DAY_SETS[value as keyof typeof EVENT_DAY_SETS]] : undefined;

const GENRES = EVENT_GENRES.flatMap((g) => g.genres as readonly string[]);

export function parseEventForm(
  formData: FormData,
): { ok: true; form: EventForm } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const type = oneOf(text(formData, "type"), EVENT_TYPES);
  if (!type) errors.type = "Choose the kind of event.";
  const repeats = oneOf(text(formData, "repeats"), EVENT_REPEATS) ?? "none";
  const tier = oneOf(text(formData, "tier"), EVENT_TIERS) ?? "free";
  const genre = text(formData, "genre");
  if (genre && !GENRES.includes(genre)) errors.genre = "Choose a genre from the list.";
  const state = optional(formData, "state");
  if (state && !EVENT_STATES.some((s) => s.name === state)) errors.state = "Choose a state from the list.";
  const online = formData.get("online") === "on";

  const ageMin = number(formData, "ageMin");
  const ageMax = number(formData, "ageMax");
  const price = number(formData, "price");
  if (ageMin === undefined) errors.ageMin = "Enter the youngest age.";
  if (ageMax === undefined) errors.ageMax = "Enter the oldest age.";
  if (price === undefined) errors.price = "Enter the price in naira, or 0 for free.";

  const rawEmail = text(formData, "submitterEmail");
  const submitterEmail = rawEmail ? normalizeEmail(rawEmail) : undefined;
  if (submitterEmail === null) errors.submitterEmail = "Enter a valid email address, or leave it empty.";
  const sourceUrl = optional(formData, "sourceUrl");
  if (sourceUrl && !/^https?:\/\/\S+$/.test(sourceUrl)) errors.sourceUrl = "Use a full link, starting https://.";

  const input: EventInput = {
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
    area: online ? undefined : optional(formData, "area"),
    ageMin: ageMin ?? 0,
    ageMax: ageMax ?? 0,
    price: price ?? 0,
    originalPrice: number(formData, "originalPrice"),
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
  };

  // Field-level messages from this form win over the shared rules for the same field.
  const all = { ...eventInputErrors(input), ...errors };
  if (Object.keys(all).length) return { ok: false, errors: all as Record<string, string> };
  return { ok: true, form: { input, submitterEmail: submitterEmail ?? undefined, sourceUrl } };
}
