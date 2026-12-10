import { isAdSlot, type AdInput } from "./ads";
import { isEmail } from "./auth";
import { IMAGE_TYPES } from "./files";

export type AdInputErrors = Partial<Record<keyof AdInput | "image", string>>;

// Ad pictures are shown large, so allow a bit more than a phone photo needs.
export const AD_IMAGE_MAX_BYTES = 3 * 1024 * 1024;
export const AD_IMAGE_TYPES = IMAGE_TYPES;

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

/** What's wrong with an ad, field by field (empty when it can be saved). */
export function adInputErrors(input: Partial<AdInput>): AdInputErrors {
  const e: AdInputErrors = {};
  if (!input.name?.trim()) e.name = "Give the ad a name.";
  else if (input.name.length > 120) e.name = "Keep the name under 120 characters.";
  if (!input.advertiser?.trim()) e.advertiser = "Add who the ad is for.";
  if (!input.slot || !isAdSlot(input.slot)) e.slot = "Choose where it shows.";
  if (!input.imageKey) e.image = "Upload the picture.";
  if (!input.altText?.trim()) e.altText = "Describe the picture for people who can’t see it.";
  else if (input.altText.length > 200) e.altText = "Keep this under 200 characters.";
  if (!input.linkUrl || !/^https:\/\/\S+$/.test(input.linkUrl)) e.linkUrl = "Use a full https:// link.";
  if (!input.startsOn || !isDate(input.startsOn)) e.startsOn = "Choose the first day.";
  if (!input.endsOn || !isDate(input.endsOn)) e.endsOn = "Choose the last day.";
  else if (input.startsOn && input.endsOn < input.startsOn) e.endsOn = "The last day can’t be before the first.";
  if (input.contactEmail && !isEmail(input.contactEmail)) e.contactEmail = "Enter a valid email address.";
  return e;
}
