import { platformToday } from "@bloom/core";
import { isPeriod, periodText } from "@/events/lib/periods";
import { isNearToday } from "@/site/lib/days";
import { periodImage } from "@/events/lib/share-image";

// The preview picture for /events/today, /events/this-week,
// /events/this-weekend and /events/this-month, one per day. Kept for an hour.
export const dynamic = "force-static";
export const revalidate = 3600;
export const generateStaticParams = () => [];

export async function GET(_request: Request, { params }: { params: Promise<{ period: string; day: string }> }) {
  const { period, day } = await params;
  if (!isPeriod(period) || !isNearToday(day, platformToday())) return new Response("Not found", { status: 404 });
  const image = await periodImage(periodText(period, day));
  return new Response(Buffer.from(image), { headers: { "Content-Type": "image/jpeg" } });
}
