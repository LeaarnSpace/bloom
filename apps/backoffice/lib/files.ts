import { IMAGE_TYPES, pictureSizeKey, type StoredFile } from "@bloom/core";

/** Whether an upload is a picture an <img> can show. */
export const isImageFile = (file: Pick<StoredFile, "contentType">) => IMAGE_TYPES.includes(file.contentType);

/**
 * Address of an upload through the admin-only file route (`/files/...`); never
 * a public URL. Given `width`, uses the smallest stored WebP size at least that
 * wide (provider pictures have them), else the original.
 */
export function adminFileUrl(file: Pick<StoredFile, "key" | "sizes">, width?: number) {
  const size = width ? file.sizes?.filter((w) => w >= width).sort((a, b) => a - b)[0] : undefined;
  const key = size ? pictureSizeKey(file.key, size) : file.key;
  return `/files/${key.split("/").map(encodeURIComponent).join("/")}`;
}
