import { pictureSizeKey } from "@bloom/core";
import { fileResponse } from "@bloom/media/file-response";
import { services } from "@/services";
import { getCurrentProvider } from "@/lib/session";
import { findOwnFile } from "@/lib/file-access";

// Pictures (logos, covers) may stay in the provider's own browser for a few
// minutes: keys never change once stored, and nothing on them is private.
// Documents keep fileResponse's no-store, so after signing out no one else on
// the same computer can open a certificate from the cache.
const PICTURE_CACHE = "private, max-age=300";

// Serves a stored upload to the provider who owns it. Documents are private
// (never shown to parents); public images will be served by the public site.
// `?w=640` asks for a picture's stored WebP size (the smallest at least that
// wide), falling back to the original when there's none.
export async function GET(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const provider = await getCurrentProvider();
  const owned = provider && (await findOwnFile(provider, key));
  if (!owned) return new Response("Not found", { status: 404 });
  if (!owned.picture) return fileResponse(await services.files.get(key));

  const width = Number(new URL(req.url).searchParams.get("w"));
  const size = width > 0 ? owned.file.sizes?.filter((w) => w >= width).sort((a, b) => a - b)[0] : undefined;
  const sized = size ? await services.files.get(pictureSizeKey(key, size)) : null;
  const response = fileResponse(
    sized?.bytes.byteLength
      ? { file: { name: owned.file.name, contentType: "image/webp" }, bytes: sized.bytes }
      : await services.files.get(key),
  );
  if (response.ok) response.headers.set("Cache-Control", PICTURE_CACHE);
  return response;
}
