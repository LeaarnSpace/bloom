import { CITIES, isCategory, parsePhone, type ProviderInput } from "@bloom/core";
import { text } from "./form";

// The profile fields an admin may correct. Documents, logo and CAC details
// stay with the provider, who uploads them.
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

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function phone(raw: string): string | undefined | null {
  if (!raw) return undefined;
  return parsePhone(raw);
}

export function parseProviderProfile(
  formData: FormData,
): { ok: true; changes: ProviderProfileChanges } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const name = text(formData, "name");
  const description = text(formData, "description");
  const city = CITIES.find((c) => c.name === text(formData, "city"));
  const area = text(formData, "area");
  const category = text(formData, "category");
  const tel = phone(text(formData, "phone"));
  const whatsapp = phone(text(formData, "whatsapp"));
  const publicEmail = text(formData, "publicEmail").toLowerCase();
  const website = text(formData, "website");
  const rawYears = text(formData, "yearsExperience");
  const years = rawYears ? Number(rawYears) : undefined;
  const experienceSummary = text(formData, "experienceSummary");

  if (name.length < 2 || name.length > 80) errors.name = "Enter a business name (2–80 characters).";
  if (description.length < 10 || description.length > 2000)
    errors.description = "Enter a description (10–2000 characters).";
  if (!city) errors.city = "Choose a city.";
  if (area && city && !city.areas.includes(area)) errors.area = `Choose an area in ${city.name}.`;
  if (category && !isCategory(category)) errors.category = "Choose a category.";
  if (tel === null)
    errors.phone = "Enter a valid phone number (with the country code if not Nigerian), or leave it empty.";
  if (whatsapp === null)
    errors.whatsapp = "Enter a valid phone number (with the country code if not Nigerian), or leave it empty.";
  if (publicEmail && !EMAIL.test(publicEmail)) errors.publicEmail = "Enter a valid email, or leave it empty.";
  if (website && !/^https?:\/\/\S+$/.test(website)) errors.website = "Enter a full web address, or leave it empty.";
  if (years !== undefined && !(Number.isInteger(years) && years >= 0 && years <= 80))
    errors.yearsExperience = "Enter whole years, or leave it empty.";

  if (Object.keys(errors).length > 0 || !city) return { ok: false, errors };
  return {
    ok: true,
    changes: {
      name,
      description,
      city: city.name,
      area: area || undefined,
      category: category || undefined,
      phone: tel ?? undefined,
      whatsapp: whatsapp ?? undefined,
      publicEmail: publicEmail || undefined,
      website: website || undefined,
      yearsExperience: years,
      experienceSummary: experienceSummary || undefined,
    },
  };
}
