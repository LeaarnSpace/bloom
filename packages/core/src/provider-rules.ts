import { parsePhone, isEmail } from "./auth";
import { isCategory } from "./catalog";
import type { ProviderInput } from "./domain";
import { isWebAddress, lengthProblem } from "./field-rules";

// Profile rules for every way a provider's details are saved (provider app,
// back office). Required fields are up to each form; these check the format.

export const PROVIDER_LIMITS = {
  name: { min: 2, max: 80 },
  description: { min: 10, max: 2000 },
  experienceSummary: { max: 2000 },
  yearsExperience: { max: 80 },
} as const;

export type ProviderProfileField =
  | "name"
  | "description"
  | "category"
  | "phone"
  | "whatsapp"
  | "publicEmail"
  | "website"
  | "yearsExperience"
  | "experienceSummary";

export type ProviderProfileErrors = Partial<Record<ProviderProfileField, string>>;

export const PHONE_PROBLEM = "Enter a phone number, for example 0801 234 5678 or +44 7911 123456.";

/** An optional phone number as typed: blank gives undefined, a bad one null, else E.164. */
export function parseOptionalPhone(raw: string): string | undefined | null {
  return raw.trim() ? parsePhone(raw) : undefined;
}

/**
 * Parses the profile fields a form sends, as trimmed text. Only the fields
 * given are parsed. Name and description are kept as typed, so a blank one
 * fails its length rule; other blank fields come back undefined.
 */
export function parseProviderProfile(raw: Partial<Record<ProviderProfileField, string>>): {
  values: Partial<ProviderInput>;
  errors: ProviderProfileErrors;
} {
  const values: Partial<ProviderInput> = {};
  const errors: ProviderProfileErrors = {};
  const L = PROVIDER_LIMITS;
  const set = (key: ProviderProfileField, message: string | undefined) => {
    if (message) errors[key] = message;
  };

  if (raw.name !== undefined) {
    values.name = raw.name;
    set("name", lengthProblem(raw.name, "a name", L.name));
  }
  if (raw.description !== undefined) {
    values.description = raw.description;
    set("description", lengthProblem(raw.description, "a description", L.description));
  }
  // Given but blank: undefined, so saving the values clears the field.
  if (raw.category !== undefined) {
    if (!raw.category || isCategory(raw.category)) values.category = raw.category || undefined;
    else errors.category = "Choose a category from the list.";
  }
  for (const key of ["phone", "whatsapp"] as const) {
    if (raw[key] === undefined) continue;
    const phone = parseOptionalPhone(raw[key]);
    if (phone === null) errors[key] = PHONE_PROBLEM;
    else values[key] = phone;
  }
  if (raw.publicEmail !== undefined) {
    const email = raw.publicEmail.toLowerCase();
    if (!email || isEmail(email)) values.publicEmail = email || undefined;
    else errors.publicEmail = "Enter a valid email address, or leave it empty.";
  }
  if (raw.website !== undefined) {
    if (!raw.website || isWebAddress(raw.website)) values.website = raw.website || undefined;
    else errors.website = "Enter a full web address starting with https://, or leave it empty.";
  }
  if (raw.yearsExperience !== undefined) {
    const years = raw.yearsExperience ? Number(raw.yearsExperience) : undefined;
    if (years === undefined || (Number.isInteger(years) && years >= 0 && years <= L.yearsExperience.max))
      values.yearsExperience = years;
    else errors.yearsExperience = `Enter whole years, from 0 to ${L.yearsExperience.max}.`;
  }
  if (raw.experienceSummary !== undefined) {
    values.experienceSummary = raw.experienceSummary || undefined;
    set("experienceSummary", lengthProblem(raw.experienceSummary, "a summary", L.experienceSummary));
  }
  return { values, errors };
}
