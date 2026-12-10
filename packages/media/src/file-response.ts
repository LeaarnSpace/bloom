import { DOCUMENT_TYPES, type StoredFile } from "@bloom/core";

// Kept apart from index.ts so the file routes don't load sharp.

/**
 * The HTTP response for a stored upload, or 404 when it's missing or has no
 * bytes (seed files are references only). Accepted upload types open in the
 * browser; anything else downloads, so a stored file can never run as a page.
 * Never cached: after signing out, someone else on the same computer mustn't
 * be able to open a certificate from the cache.
 */
export function fileResponse(found: { file: Pick<StoredFile, "name" | "contentType">; bytes: Uint8Array } | null) {
  if (!found || found.bytes.byteLength === 0) return new Response("Not found", { status: 404 });
  const { file, bytes } = found;
  const inline = DOCUMENT_TYPES.includes(file.contentType);
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": inline ? file.contentType : "application/octet-stream",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
