import { adImageVariantKey } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { adServices } from "@/services";

// An ad's picture (the full-width copy), for admins: pending and rejected
// ads' pictures aren't public.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { ads, files } = adServices();
  const ad = await ads.getById((await params).id);
  const found = ad && (await files.get(adImageVariantKey(ad.imageKey, 1764)));
  if (!found) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(found.bytes), {
    headers: {
      "Content-Type": found.file.contentType,
      "X-Content-Type-Options": "nosniff",
      // The URL carries the picture's key, so a new picture is a new URL.
      "Cache-Control": "private, max-age=86400",
    },
  });
}
