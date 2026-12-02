import { isCountable, isServableAd } from "@/events/lib/ads";
import { lagosToday } from "@/events/lib/listing";
import { adServices } from "@/events/services";

// Sent by the page (navigator.sendBeacon) once an ad has been on screen.
// Counts only; nothing about the visitor is stored.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (isCountable(request)) {
    const { ads, adStats } = adServices();
    const ad = await ads.getById((await params).id);
    if (ad && isServableAd(ad)) await adStats.record(ad.id, "impression", lagosToday());
  }
  return new Response(null, { status: 204 });
}
