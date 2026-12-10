import { addDays } from "@bloom/core";
import { loadCatalogue } from "@/events/lib/catalogue";
import { isLocalDate } from "@/events/lib/dates";
import { lagosToday } from "@/events/lib/listing";

// The upcoming events (card fields) for What's on views the page wasn't built
// with, by Lagos day: /api/events/upcoming/2026-12-10. Each day's file is made
// on its first request and kept like the pages (see app/(events)); an event
// change refreshes it (app/api/revalidate).
export const dynamic = "force-static";
export const revalidate = 3600;
export const generateStaticParams = () => [];

export async function GET(_request: Request, { params }: { params: Promise<{ day: string }> }) {
  const { day } = await params;
  // Only around today, so nobody can fill the cache with other days.
  const today = lagosToday();
  if (!isLocalDate(day) || day < addDays(today, -1) || day > addDays(today, 1)) {
    return new Response("Not found", { status: 404 });
  }
  return Response.json(await loadCatalogue(day));
}
