// Provider pictures (logos, listing covers) and their public copies. Stored
// privately like any upload; the WebP sizes are copied to the public bucket
// only while the record they belong to is approved, and taken down otherwise.
import type { PublicFiles } from "./ads";
import type { FileStorage, StoredFile } from "./files";

/** Widths made for each kind of picture: card/phone size and twice that for sharp screens. */
export const PICTURE_SIZES = {
  cover: [640, 1280],
  logo: [160, 320],
} as const satisfies Record<string, readonly number[]>;
export type PictureKind = keyof typeof PICTURE_SIZES;

export const pictureSizeKey = (key: string, width: number) => `${key}/w${width}.webp`;

/** Public address of one size (needs the public bucket's base URL). */
export const pictureUrl = (baseUrl: string, file: StoredFile, width: number) =>
  `${baseUrl.replace(/\/$/, "")}/${pictureSizeKey(file.key, width)}`;

/** `srcset` for a picture on the public site, or undefined if it has no sizes. */
export function pictureSrcSet(baseUrl: string, file: StoredFile): string | undefined {
  if (!file.sizes?.length) return undefined;
  return file.sizes.map((w) => `${pictureUrl(baseUrl, file, w)} ${w}w`).join(", ");
}

interface PictureServices {
  files: FileStorage;
  publicFiles?: PublicFiles;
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

/** A listing's cover is public only while the listing is approved and not paused. */
export const syncListingPictures = (
  services: PictureServices,
  listing: { status: string; pausedAt?: string; cover?: StoredFile },
) => syncPicture(services, listing.cover, listing.status === "approved" && !listing.pausedAt);

/** A provider's logo is public only while the provider is approved. */
export const syncProviderPictures = (services: PictureServices, provider: { status: string; logo?: StoredFile }) =>
  syncPicture(services, provider.logo, provider.status === "approved");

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
export const listingUploads = (l: { cover?: StoredFile; priceList?: StoredFile }): StoredFile[] =>
  [l.cover, l.priceList].filter((f): f is StoredFile => !!f);
