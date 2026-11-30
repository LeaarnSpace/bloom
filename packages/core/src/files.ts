// Uploaded documents (CAC certificates, qualifications, logos, cover images,
// price lists). Records only ever hold this reference; the bytes live in
// whatever FileStorage adapter is wired in (memory now, e.g. Cloudflare R2 later).
export interface StoredFile {
  key: string;
  // The name it was uploaded with, shown back to the provider.
  name: string;
  contentType: string;
  size: number;
  // UTC instant (ISO 8601 with "Z").
  uploadedAt: string;
  // Pictures only: the WebP widths stored beside it, at `${key}/w<width>.webp`
  // (see pictures.ts). Those copies are what the public site serves.
  sizes?: number[];
}

export interface FileUpload {
  /** Where to store it. Generated (random) when left out. */
  key?: string;
  name: string;
  contentType: string;
  bytes: Uint8Array;
}

export interface FileStorage {
  put(upload: FileUpload): Promise<StoredFile>;
  get(key: string): Promise<{ file: StoredFile; bytes: Uint8Array } | null>;
  remove(key: string): Promise<void>;
}

// What the apps accept. Checked in server actions before anything is stored.
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const DOCUMENT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// What a file really is, from its first bytes. Browsers report the type from
// the file name, which anyone can change, so uploads are checked with this.
export function detectFileType(bytes: Uint8Array): string | undefined {
  const starts = (sig: number[], at = 0) => sig.every((b, i) => bytes[at + i] === b);
  if (starts([0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf"; // %PDF-
  if (starts([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp"; // RIFF....WEBP
  return undefined;
}
