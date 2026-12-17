import { formText as text, parseProviderProfile, type Location, type ProviderInput } from "@bloom/core";
import { parseStateArea } from "./location-input";

// The profile fields an admin may correct. Documents, logo and CAC details
// stay with the provider, who uploads them. The rules are core's, shared with
// the provider app.
export type ProviderProfileChanges = Pick<
  ProviderInput,
  | "name"
  | "description"
  | "city"
  | "area"
  | "category"
  | "phone"
  | "whatsapp"
  | "publicEmail"
  | "website"
  | "yearsExperience"
  | "experienceSummary"
>;

const FIELDS = [
  "name",
  "description",
  "category",
  "phone",
  "whatsapp",
  "publicEmail",
  "website",
  "yearsExperience",
  "experienceSummary",
] as const;

export function parseProviderChanges(
  formData: FormData,
  locations: readonly Location[],
): { ok: true; changes: ProviderProfileChanges } | { ok: false; errors: Record<string, string> } {
  const { values, errors } = parseProviderProfile(Object.fromEntries(FIELDS.map((f) => [f, text(formData, f)])));
  const { city, area, errors: placeErrors } = parseStateArea(formData, locations);
  const failed: Record<string, string> = { ...errors, ...placeErrors };

  if (Object.keys(failed).length > 0 || !city) return { ok: false, errors: failed };
  return {
    ok: true,
    changes: {
      name: values.name!,
      description: values.description!,
      city,
      area,
      category: values.category,
      phone: values.phone,
      whatsapp: values.whatsapp,
      publicEmail: values.publicEmail,
      website: values.website,
      yearsExperience: values.yearsExperience,
      experienceSummary: values.experienceSummary,
    },
  };
}
