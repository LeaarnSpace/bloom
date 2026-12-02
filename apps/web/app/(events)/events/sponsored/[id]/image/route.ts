import { AD_IMAGE_WIDTHS, adImageVariantKey, type AdImageWidth } from "@bloom/core";
import { isServableAd } from "@/events/lib/ads";
import { adServices } from "@/events/services";

// An approved or paused ad's picture, at ?w= (882 or 1764). Only used where
// there is no public CDN bucket (local development); otherwise pages link to
// the CDN. Pending and rejected ads' pictures are never served. Dates aren't
// checked, so a page loaded just before midnight still shows its picture.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const asked = Number(new URL(request.url).searchParams.get("w"));
  const width: AdImageWidth = AD_IMAGE_WIDTHS.find((w) => w === asked) ?? 1764;
  const { ads, files } = adServices();
  const ad = await ads.getById((await params).id);
  const found = ad && isServableAd(ad) ? await files.get(adImageVariantKey(ad.imageKey, width)) : null;
  if (!found) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(found.bytes), {
    headers: {
      "Content-Type": found.file.contentType,
      "X-Content-Type-Options": "nosniff",
      // The URL carries the picture's key (?v=), so it never changes.
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
