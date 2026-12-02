import { isCountable, isServableAd } from "@/events/lib/ads";
import { lagosToday } from "@/events/lib/listing";
import { withBase } from "@/events/lib/paths";
import { adServices } from "@/events/services";

// A click on an ad: count it, then go to the advertiser. Only approved and
// paused ads redirect (isServableAd), so this can't be used to send people
// anywhere else.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { ads, adStats } = adServices();
  const ad = await ads.getById((await params).id);
  if (!ad || !isServableAd(ad)) return go(withBase("/"));
  if (isCountable(request)) await adStats.record(ad.id, "click", lagosToday());
  return go(ad.linkUrl);
}

function go(location: string) {
  return new Response(null, {
    status: 302,
    headers: { Location: location, "Cache-Control": "no-store", "Referrer-Policy": "origin" },
  });
}
