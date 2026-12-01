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

/** An area in thousandths of the picture's width and height (see EventImageCrop in core). */
export interface PictureArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The best area of a picture to show in a box of the given shape: as large as
 * fits, centred on the busiest part (faces, text, detail). Give it an upright
 * picture (e.g. one from pictureSizes).
 */
export async function suggestArea(bytes: Uint8Array, shape: { width: number; height: number }): Promise<PictureArea> {
  const input = await open(bytes);
  const { width = 1, height = 1 } = await input.metadata();
  const { info } = await input
    .clone()
    .resize(256, 256, { fit: "cover", position: sharp.strategy.attention })
    .toBuffer({ resolveWithObject: true });
  const at = info as typeof info & { attentionX?: number; attentionY?: number };
  // The largest box of the shape, in picture pixels.
  const ratio = shape.width / shape.height;
  const w = Math.min(width, height * ratio);
  const h = w / ratio;
  const centre = (focus: number | undefined, size: number, span: number) =>
    Math.max(0, Math.min(size - span, (focus ?? size / 2) - span / 2));
  const left = centre(at.attentionX, width, w);
  const top = centre(at.attentionY, height, h);
  return toThousandths({ left, top, w, h }, width, height);
}

function toThousandths(px: { left: number; top: number; w: number; h: number }, width: number, height: number) {
  const x = Math.round((px.left / width) * 1000);
  const y = Math.round((px.top / height) * 1000);
  return {
    x,
    y,
    width: Math.min(1000 - x, Math.round((px.w / width) * 1000)),
    height: Math.min(1000 - y, Math.round((px.h / height) * 1000)),
  };
}

/** The area cut out and saved as WebP at exactly the given size (enlarged if it must be). */
export async function cropPicture(
  bytes: Uint8Array,
  area: PictureArea,
  size: { width: number; height: number },
): Promise<Uint8Array> {
  const input = await open(bytes);
  const upright = sharp(await input.clone().rotate().toBuffer());
  const { width = 1, height = 1 } = await upright.metadata();
  const left = Math.min(width - 1, Math.round((area.x / 1000) * width));
  const top = Math.min(height - 1, Math.round((area.y / 1000) * height));
  const region = {
    left,
    top,
    width: Math.max(1, Math.min(width - left, Math.round((area.width / 1000) * width))),
    height: Math.max(1, Math.min(height - top, Math.round((area.height / 1000) * height))),
  };
  return new Uint8Array(
    await upright
      .extract(region)
      .resize(size.width, size.height, { fit: "cover" })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer(),
  );
}
