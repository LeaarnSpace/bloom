// Provider pictures (logos, listing covers) and their public copies. Stored
// privately like any upload; the WebP sizes are copied to the public bucket
// only while the record they belong to is approved, and taken down otherwise.
import type { PublicFiles } from "./ads";
import type { FileStorage, StoredFile } from "./files";
import type { ProviderRepository } from "./ports";

/**
 * Widths made for each kind of picture, for sharp screens too.
 * - cover: a listing's cover and its other photos, all 732 × 472 in shape.
 *   Shown at 732 × 472 on the activity page, 140 × 100 as gallery thumbnails
 *   and in the 145 × 145 card picture (320 covers both on 2x screens), and
 *   1464 for 2x screens at full size.
 * Pictures uploaded before these sizes keep the widths in their own `sizes`.
 */
export const PICTURE_SIZES = {
  cover: [320, 732, 1464],
  logo: [160, 320],
} as const satisfies Record<string, readonly number[]>;
export type PictureKind = keyof typeof PICTURE_SIZES;

export const pictureSizeKey = (key: string, width: number) => `${key}/w${width}.webp`;

/** Public address of one size (needs the public bucket's base URL). */
export const pictureUrl = (baseUrl: string, file: StoredFile, width: number) =>
  `${baseUrl.replace(/\/$/, "")}/${pictureSizeKey(file.key, width)}`;

interface PictureServices {
  files: FileStorage;
  publicFiles?: PublicFiles;
  // When given, pictures of a provider hidden from the site (deactivated, or
  // an account suspected of fraud: isHiddenFromSite) are never published,
  // whatever the record's status. Services always has it.
  providers?: Pick<ProviderRepository, "getPublicById">;
}

// False when the provider is hidden from the site (getPublicById is null for those).
async function providerOnSite(services: PictureServices, providerId: string | undefined): Promise<boolean> {
  if (!services.providers || !providerId) return true;
  return !!(await services.providers.getPublicById(providerId));
}

async function publish({ files, publicFiles }: PictureServices, file: StoredFile) {
  if (!publicFiles || !file.sizes?.length) return;
  await Promise.all(
    file.sizes.map(async (w) => {
      const key = pictureSizeKey(file.key, w);
      const found = await files.get(key);
      if (!found) throw new Error(`Picture size ${key} is missing`);
      await publicFiles.storage.put({ key, name: found.file.name, contentType: "image/webp", bytes: found.bytes });
    }),
  );
}

async function unpublish({ publicFiles }: { publicFiles?: PublicFiles }, file: StoredFile) {
  if (!publicFiles || !file.sizes?.length) return;
  await Promise.all(file.sizes.map((w) => publicFiles.storage.remove(pictureSizeKey(file.key, w))));
  await publicFiles.purge?.(file.sizes.map((w) => pictureUrl(publicFiles.baseUrl, file, w)));
}

/** Public while `visible`, private otherwise. Safe to call after any change. */
export async function syncPicture(services: PictureServices, file: StoredFile | undefined, visible: boolean) {
  if (!file) return;
  await (visible ? publish(services, file) : unpublish(services, file));
}

/** A listing's pictures: the cover, then its other photos. */
export const listingPictures = (l: { cover?: StoredFile; photos?: StoredFile[] }): StoredFile[] =>
  [l.cover, ...(l.photos ?? [])].filter((f): f is StoredFile => !!f);

/**
 * A listing's pictures are public only while the listing is approved and not
 * paused, and its provider is on the site.
 */
export async function syncListingPictures(
  services: PictureServices,
  listing: { providerId?: string; status: string; pausedAt?: string; cover?: StoredFile; photos?: StoredFile[] },
) {
  const pictures = listingPictures(listing);
  if (!pictures.length) return;
  const visible =
    listing.status === "approved" && !listing.pausedAt && (await providerOnSite(services, listing.providerId));
  await Promise.all(pictures.map((p) => syncPicture(services, p, visible)));
}

/** A provider's logo is public only while the provider is approved and on the site. */
export async function syncProviderPictures(
  services: PictureServices,
  provider: { id?: string; status: string; logo?: StoredFile },
) {
  if (!provider.logo) return;
  const visible = provider.status === "approved" && (await providerOnSite(services, provider.id));
  await syncPicture(services, provider.logo, visible);
}

/** Deletes an upload everywhere: its public copies, its sizes and the file. */
export async function removeUpload(services: PictureServices, file: StoredFile | undefined): Promise<void> {
  if (!file) return;
  await unpublish(services, file);
  await Promise.all(
    [file.key, ...(file.sizes ?? []).map((w) => pictureSizeKey(file.key, w))].map((k) => services.files.remove(k)),
  );
}

/** Every upload a provider record points to. */
export const providerUploads = (p: {
  logo?: StoredFile;
  cac?: { certificate?: StoredFile };
  safetyPolicy?: StoredFile;
  qualifications?: { file: StoredFile }[];
}): StoredFile[] =>
  [p.logo, p.cac?.certificate, p.safetyPolicy, ...(p.qualifications ?? []).map((q) => q.file)].filter(
    (f): f is StoredFile => !!f,
  );

/** Every upload a listing points to. */
export const listingUploads = (l: {
  cover?: StoredFile;
  photos?: StoredFile[];
  priceList?: StoredFile;
}): StoredFile[] => [...listingPictures(l), ...(l.priceList ? [l.priceList] : [])];
