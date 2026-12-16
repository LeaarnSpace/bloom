import { loadCatalogue } from "@/events/lib/catalogue";
import { lagosToday } from "@/events/lib/listing";
import { isNearToday, isPeriod, periodEvents, periodText } from "@/events/lib/periods";
import { periodImage } from "@/events/lib/share-image";

// The preview picture for /events/today, /events/this-week and
// /events/this-weekend, one per day. Kept like an event's (../../[slug]).
export const dynamic = "force-static";
export const revalidate = 3600;
export const generateStaticParams = () => [];

export async function GET(_request: Request, { params }: { params: Promise<{ period: string; day: string }> }) {
  const { period, day } = await params;
  if (!isPeriod(period) || !isNearToday(day, lagosToday())) return new Response("Not found", { status: 404 });
  const count = periodEvents(await loadCatalogue(day), period, day).length;
  const image = await periodImage(periodText(period, day), count);
  return new Response(Buffer.from(image), { headers: { "Content-Type": "image/jpeg" } });
}
