import { pictureSizeKey, pictureUrl, type StoredFile } from "@bloom/core";
import { services } from "@/services";

/** A picture's address at each of its widths, for <img srcset>. */
export interface Picture {
  src: string;
  srcSet?: string;
}

// Covers and logos of approved records are on the CDN (core pictures.ts).
// Without a public bucket (local development) app/activities/pictures serves
// them from the private store.
export function storedPicture(file: StoredFile | undefined): Picture | undefined {
  if (!file?.sizes?.length) return undefined;
  const base = services.publicFiles?.baseUrl;
  const url = (w: number) => (base ? pictureUrl(base, file, w) : `/pictures/${pictureSizeKey(file.key, w)}`);
  return { src: url(file.sizes[0]!), srcSet: file.sizes.map((w) => `${url(w)} ${w}w`).join(", ") };
}
