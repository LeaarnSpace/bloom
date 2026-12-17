import {
  detectFileType,
  DOCUMENT_TYPES,
  IMAGE_TYPES,
  MAX_UPLOAD_BYTES,
  PICTURE_SIZES,
  pictureSizeKey,
  removeUpload,
  type PictureKind,
  type StoredFile,
} from "@bloom/core";
import { cleanPicture, pictureSizes, UnreadableImageError } from "@bloom/media";
import { services } from "@/services";

/** "document": PDF or picture, kept private. A picture kind also gets public-ready sizes. */
export type UploadKind = "document" | PictureKind;

export type UploadResult = { ok: true; file: StoredFile } | { ok: false; error: string };

const ERRORS = {
  document: "Upload a PDF or an image (JPG, PNG or WebP).",
  picture: "Upload a JPG, PNG or WebP image.",
  unreadable: "That picture couldn’t be opened. Try saving it again as JPG or PNG.",
};

const webpName = (name: string) => `${name.replace(/\.[^.]*$/, "") || "picture"}.webp`;

// Checks and stores an upload through the FileStorage port:
// - the type comes from the file's own bytes, not the name the browser reports;
// - pictures are re-saved as WebP (upright, at most 2400px) so GPS location,
//   camera and other details never reach storage, and anything hidden in the
//   original file is dropped;
// - logos and covers also get the sizes the public site serves (pictures.ts).
export async function storeUpload(upload: File, kind: UploadKind): Promise<UploadResult> {
  const picture = kind !== "document";
  if (upload.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: `Files can be up to ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB.` };
  }
  const bytes = new Uint8Array(await upload.arrayBuffer());
  const type = detectFileType(bytes);
  const allowed: readonly string[] = picture ? IMAGE_TYPES : DOCUMENT_TYPES;
  if (!type || !allowed.includes(type)) return { ok: false, error: picture ? ERRORS.picture : ERRORS.document };

  const name = upload.name.slice(0, 120) || "upload";
  if (type === "application/pdf")
    return { ok: true, file: await services.files.put({ name, contentType: type, bytes }) };

  try {
    const sizes = picture ? PICTURE_SIZES[kind] : [];
    const [full, made] = await Promise.all([cleanPicture(bytes), pictureSizes(bytes, sizes)]);
    const file = await services.files.put({ name: webpName(name), contentType: "image/webp", bytes: full });
    await Promise.all(
      sizes.map((w) =>
        services.files.put({
          key: pictureSizeKey(file.key, w),
          name: `w${w}.webp`,
          contentType: "image/webp",
          bytes: made[w],
        }),
      ),
    );
    return { ok: true, file: sizes.length ? { ...file, sizes: [...sizes] } : file };
  } catch (error) {
    if (error instanceof UnreadableImageError) return { ok: false, error: ERRORS.unreadable };
    throw error;
  }
}

/**
 * A stored file with its "Replace" upload and "Remove" button applied. A new
 * upload takes its place (a failed one is reported in `errors[errorKey]` and
 * keeps the old file); `remove` then drops whatever is left. Replaced and
 * removed files go to `discard`, to delete once the change is saved.
 */
export async function replaceUpload(
  current: StoredFile | undefined,
  upload: File | null,
  kind: UploadKind,
  opts: { errors: Record<string, string>; errorKey: string; discard: StoredFile[]; remove?: boolean },
): Promise<StoredFile | undefined> {
  let file = current;
  if (upload) {
    const stored = await storeUpload(upload, kind);
    if (!stored.ok) opts.errors[opts.errorKey] = stored.error;
    else {
      if (file) opts.discard.push(file);
      file = stored.file;
    }
  }
  if (opts.remove && file) {
    opts.discard.push(file);
    file = undefined;
  }
  return file;
}

/** Deletes uploads everywhere (public copies, sizes, the file). */
export const removeUploads = (files: (StoredFile | undefined)[]) =>
  Promise.all(files.map((f) => removeUpload(services, f)));

/**
 * Where the app serves an upload (app/files). With `width`, a picture with
 * stored sizes comes as the smallest WebP size at least that wide instead of
 * the full-size original.
 */
export function fileUrl(file: StoredFile, width?: number): string {
  const url = `/files/${encodeURIComponent(file.key)}`;
  return width && file.sizes?.length ? `${url}?w=${width}` : url;
}
