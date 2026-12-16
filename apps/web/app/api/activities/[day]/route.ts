import { platformToday } from "@bloom/core";
import { loadActivities } from "@/activities/lib/catalogue";
import { isNearToday } from "@/events/lib/periods";

// The activities (card fields) for choices a page wasn't built with, by Lagos
// day. Made on its first request and kept, like api/events/upcoming.
export const dynamic = "force-static";
export const revalidate = 3600;
export const generateStaticParams = () => [];

export async function GET(_request: Request, { params }: { params: Promise<{ day: string }> }) {
  const { day } = await params;
  if (!isNearToday(day, platformToday())) return new Response("Not found", { status: 404 });
  return Response.json(await loadActivities(day));
}
