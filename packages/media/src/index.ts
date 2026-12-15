import type { AdImageWidth } from "@bloom/core";
import sharp from "sharp";

// The ad sizes. Repeated from @bloom/core (AD_IMAGE_WIDTHS) because the seed
// script loads this file directly and can't follow core's imports; the type
// keeps the two in step.
const AD_WIDTHS = [882, 1764] as const satisfies readonly AdImageWidth[];

// Visually the same as the upload at a fraction of the size (the Figma demo ad:
// 744 KB JPEG → 89 KB at full width, 37 KB at half).
const WEBP_QUALITY = 82;
const JPEG_QUALITY = 84;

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

/** The picture filling a box of the given size, as JPEG (for tools that can't read WebP). */
export async function coverJpeg(bytes: Uint8Array, size: { width: number; height: number }): Promise<Uint8Array> {
  const input = await open(bytes);
  return jpeg(input.rotate().resize(size.width, size.height, { fit: "cover" }));
}

/** The picture re-saved as JPEG at its own size (see-through parts turn white). */
export const asJpeg = async (bytes: Uint8Array): Promise<Uint8Array> => jpeg(await open(bytes));

const jpeg = async (input: ReturnType<typeof sharp>) =>
  new Uint8Array(
    await input.flatten({ background: "#ffffff" }).jpeg({ quality: JPEG_QUALITY, mozjpeg: true }).toBuffer(),
  );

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
  // The area in pixels. It may reach past the picture's edges (zoomed out to
  // show all of a square banner in a wide box).
  const left = Math.round((area.x / 1000) * width);
  const top = Math.round((area.y / 1000) * height);
  const areaWidth = Math.max(1, Math.round((area.width / 1000) * width));
  const areaHeight = Math.max(1, Math.round((area.height / 1000) * height));
  const inside = left >= 0 && top >= 0 && left + areaWidth <= width && top + areaHeight <= height;

  if (inside)
    return new Uint8Array(
      await upright
        .extract({ left, top, width: areaWidth, height: areaHeight })
        .resize(size.width, size.height, { fit: "cover" })
        .webp({ quality: WEBP_QUALITY })
        .toBuffer(),
    );

  // Past the edges: the part of the picture inside the area, scaled, over a
  // blurred copy of the whole picture filling the box (no empty bars).
  const scale = size.width / areaWidth;
  const cut = {
    left: Math.max(0, left),
    top: Math.max(0, top),
    right: Math.min(width, left + areaWidth),
    bottom: Math.min(height, top + areaHeight),
  };
  const background = await upright
    .clone()
    .resize(size.width, size.height, { fit: "cover" })
    .blur(Math.max(size.width, size.height) / BLUR_DIVISOR)
    .toBuffer();
  // Where the piece goes, and its size kept inside the box despite rounding.
  const at = {
    left: clampTo(Math.round((cut.left - left) * scale), size.width - 1),
    top: clampTo(Math.round((cut.top - top) * scale), size.height - 1),
  };
  const piece = await upright
    .clone()
    .extract({ left: cut.left, top: cut.top, width: cut.right - cut.left, height: cut.bottom - cut.top })
    .resize(
      clampTo(Math.round((cut.right - cut.left) * scale), size.width - at.left) || 1,
      clampTo(Math.round((cut.bottom - cut.top) * scale), size.height - at.top) || 1,
      { fit: "fill" },
    )
    .toBuffer();
  return new Uint8Array(
    await sharp(background)
      .composite([{ input: piece, ...at }])
      .webp({ quality: WEBP_QUALITY })
      .toBuffer(),
  );
}

const clampTo = (v: number, high: number) => Math.max(0, Math.min(high, v));

/**
 * How soft the fill behind a zoomed-out picture is: the blur's standard
 * deviation is the box's longer side over this. The back office's crop tool
 * uses the same (2.5% of the box), so its preview matches.
 */
export const BLUR_DIVISOR = 40;
