import {
  AD_IMAGE_MAX_BYTES,
  AD_IMAGE_TYPES,
  adInputErrors,
  type AdInput,
  type AdInputErrors,
  type AdSlot,
} from "@bloom/core";
import { text } from "./form";

export type ParsedAdForm =
  { ok: true; input: Omit<AdInput, "imageKey">; image?: File } | { ok: false; errors: AdInputErrors };

const optional = (value: string) => value || undefined;

// Reads the ad form. A new picture is optional when the ad already has one.
export function parseAdForm(formData: FormData, hasImage: boolean): ParsedAdForm {
  const input: Omit<AdInput, "imageKey"> = {
    name: text(formData, "name"),
    advertiser: text(formData, "advertiser"),
    slot: text(formData, "slot") as AdSlot,
    altText: text(formData, "altText"),
    linkUrl: text(formData, "linkUrl"),
    startsOn: text(formData, "startsOn"),
    endsOn: text(formData, "endsOn"),
    contactEmail: optional(text(formData, "contactEmail").toLowerCase()),
    notes: optional(text(formData, "notes")),
  };
  const file = formData.get("image");
  const image = file instanceof File && file.size > 0 ? file : undefined;

  const errors = adInputErrors({ ...input, imageKey: image || hasImage ? "set" : "" });
  if (input.notes && input.notes.length > 2000) errors.notes = "Keep notes under 2,000 characters.";
  if (image && !AD_IMAGE_TYPES.includes(image.type)) errors.image = "Use a JPG, PNG or WebP picture.";
  else if (image && image.size > AD_IMAGE_MAX_BYTES)
    errors.image = `Use a picture under ${AD_IMAGE_MAX_BYTES / 1024 / 1024} MB.`;
  // The browser drops a chosen file after a failed submit, so ask for it again.
  if (Object.keys(errors).length > 0) {
    if (image && !errors.image) errors.image = "Choose the picture again.";
    return { ok: false, errors };
  }
  return { ok: true, input, image };
}
