import { platformToday } from "@bloom/core";
import { loadCatalogue } from "@/events/lib/catalogue";
import { isNearToday } from "@/site/lib/days";

// The upcoming events (card fields) for What's on views the page wasn't built
// with, by Lagos day: /api/events/upcoming/2026-12-10. Each day's file is made
// on its first request and kept like the pages (see app/(browse)); an event
// change refreshes it (app/api/revalidate).
export const dynamic = "force-static";
export const revalidate = 3600;
export const generateStaticParams = () => [];

export async function GET(_request: Request, { params }: { params: Promise<{ day: string }> }) {
  const { day } = await params;
  if (!isNearToday(day, platformToday())) return new Response("Not found", { status: 404 });
  return Response.json(await loadCatalogue(day));
}
