import { lagosToday } from "@/events/lib/listing";
import { isNearToday, isPeriod, periodText } from "@/events/lib/periods";
import { periodImage } from "@/events/lib/share-image";

// The preview picture for /events/today, /events/this-week,
// /events/this-weekend and /events/this-month, one per day. Kept like an event's (../../[slug]).
export const dynamic = "force-static";
export const revalidate = 3600;
export const generateStaticParams = () => [];

export async function GET(_request: Request, { params }: { params: Promise<{ period: string; day: string }> }) {
  const { period, day } = await params;
  if (!isPeriod(period) || !isNearToday(day, lagosToday())) return new Response("Not found", { status: 404 });
  const image = await periodImage(periodText(period, day));
  return new Response(Buffer.from(image), { headers: { "Content-Type": "image/jpeg" } });
}
