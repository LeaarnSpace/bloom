import { AD_IMAGE_WIDTHS, adImageVariantKey } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { adServices } from "@/services";

// An ad's picture, for admins: pending and rejected ads' pictures aren't
// public. The full-width copy, or ?w=882 for the smaller one (list thumbnails).
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { ads, files } = adServices();
  const asked = Number(new URL(request.url).searchParams.get("w"));
  const width = AD_IMAGE_WIDTHS.find((w) => w === asked) ?? 1764;
  const ad = await ads.getById((await params).id);
  const found = ad && (await files.get(adImageVariantKey(ad.imageKey, width)));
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
