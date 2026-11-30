import type { AdImageWidth } from "@bloom/core";
import sharp from "sharp";

// The ad sizes. Repeated from @bloom/core (AD_IMAGE_WIDTHS) because the seed
// script loads this file directly and can't follow core's imports; the type
// keeps the two in step.
const AD_WIDTHS = [882, 1764] as const satisfies readonly AdImageWidth[];

// Visually the same as the upload at a fraction of the size (the Figma demo ad:
// 744 KB JPEG → 89 KB at full width, 37 KB at half).
const WEBP_QUALITY = 82;

// The kept copy of an uploaded picture: large enough to read any certificate
// photo, small enough not to waste storage.
const FULL_MAX = 2400;

export class UnreadableImageError extends Error {}

async function open(bytes: Uint8Array) {
  const input = sharp(bytes, { failOn: "error", limitInputPixels: 50_000_000 });
  try {
    await input.metadata();
  } catch {
    throw new UnreadableImageError("The picture couldn’t be read.");
  }
  return input;
}

// Upright from the camera's EXIF, then WebP. sharp writes no metadata unless
// asked, so GPS location, device and dates are dropped.
const toWebp = async (input: ReturnType<typeof sharp>, width: number) =>
  new Uint8Array(
    await input.clone().rotate().resize({ width, withoutEnlargement: true }).webp({ quality: WEBP_QUALITY }).toBuffer(),
  );

/** WebP copies at each width (never enlarged, metadata removed). */
export async function pictureSizes<W extends number>(
  bytes: Uint8Array,
  widths: readonly W[],
): Promise<Record<W, Uint8Array>> {
  const input = await open(bytes);
  const out = await Promise.all(widths.map(async (w) => [w, await toWebp(input, w)] as const));
  return Object.fromEntries(out) as Record<W, Uint8Array>;
}

/** The picture re-saved as WebP, at most 2400px wide, with its metadata removed. */
export async function cleanPicture(bytes: Uint8Array): Promise<Uint8Array> {
  return toWebp(await open(bytes), FULL_MAX);
}

/** WebP copies of an ad picture at each served width. */
export const adImageVariants = (bytes: Uint8Array): Promise<Record<AdImageWidth, Uint8Array>> =>
  pictureSizes(bytes, AD_WIDTHS);
