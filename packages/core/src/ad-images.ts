// Ad pictures and the copies made of them. Self-contained (type imports only)
// so the database seed script can load it directly.
import type { PublicFiles } from "./ads";
import type { FileStorage } from "./files";

// Every ad picture is stored as WebP at these widths: the slot's full width
// for large and high-density screens, half for phones. Served with srcset, so
// each visitor downloads only the size they need.
export const AD_IMAGE_WIDTHS = [882, 1764] as const;
export type AdImageWidth = (typeof AD_IMAGE_WIDTHS)[number];

/** "ads/<uuid>": the folder that holds one picture's files. */
export type AdImageKey = string;

export const adImageOriginalKey = (base: AdImageKey) => `${base}/original`;
export const adImageVariantKey = (base: AdImageKey, width: AdImageWidth) => `${base}/w${width}.webp`;
const variantKeys = (base: AdImageKey) => AD_IMAGE_WIDTHS.map((w) => adImageVariantKey(base, w));

/** Public address of one size, when pictures are served from the CDN. */
export const adImageUrl = (publicFiles: Pick<PublicFiles, "baseUrl">, base: AdImageKey, width: AdImageWidth) =>
  `${publicFiles.baseUrl.replace(/\/$/, "")}/${adImageVariantKey(base, width)}`;

export interface AdImageUpload {
  /** The file as uploaded, kept so new sizes can be made later. */
  original: { name: string; contentType: string; bytes: Uint8Array };
  /** WebP at each width in AD_IMAGE_WIDTHS. */
  variants: Record<AdImageWidth, Uint8Array>;
}

/** Stores a new picture (original and sizes) privately. Returns its key. */
export async function storeAdImage(files: FileStorage, base: AdImageKey, image: AdImageUpload): Promise<AdImageKey> {
  await Promise.all([
    files.put({ ...image.original, key: adImageOriginalKey(base) }),
    ...AD_IMAGE_WIDTHS.map((w) =>
      files.put({
        key: adImageVariantKey(base, w),
        name: `w${w}.webp`,
        contentType: "image/webp",
        bytes: image.variants[w],
      }),
    ),
  ]);
  return base;
}

/** Copies the sizes to the public CDN bucket (when there is one). */
export async function publishAdImage(
  services: { files: FileStorage; publicFiles?: PublicFiles },
  base: AdImageKey,
): Promise<void> {
  const { files, publicFiles } = services;
  if (!publicFiles) return;
  await Promise.all(
    variantKeys(base).map(async (key) => {
      const found = await files.get(key);
      if (!found) throw new Error(`Ad picture ${key} is missing`);
      await publicFiles.storage.put({
        key,
        name: found.file.name,
        contentType: found.file.contentType,
        bytes: found.bytes,
      });
    }),
  );
}

/** Takes the sizes off the CDN and clears them from its cache. */
export async function unpublishAdImage(services: { publicFiles?: PublicFiles }, base: AdImageKey): Promise<void> {
  const { publicFiles } = services;
  if (!publicFiles) return;
  await Promise.all(variantKeys(base).map((key) => publicFiles.storage.remove(key)));
  await publicFiles.purge?.(AD_IMAGE_WIDTHS.map((w) => adImageUrl(publicFiles, base, w)));
}

/**
 * Public when approved or paused (a pause is only for now: pages already open
 * keep the picture, and views and clicks on it still count), private
 * otherwise. Safe to call after any change.
 */
export async function syncAdImage(
  services: { files: FileStorage; publicFiles?: PublicFiles },
  ad: { status: string; imageKey: AdImageKey },
): Promise<void> {
  if (ad.status === "approved" || ad.status === "paused") await publishAdImage(services, ad.imageKey);
  else await unpublishAdImage(services, ad.imageKey);
}

/** Removes a picture everywhere: CDN copies and private files. */
export async function deleteAdImage(
  services: { files: FileStorage; publicFiles?: PublicFiles },
  base: AdImageKey,
): Promise<void> {
  await unpublishAdImage(services, base);
  await Promise.all([adImageOriginalKey(base), ...variantKeys(base)].map((key) => services.files.remove(key)));
}
