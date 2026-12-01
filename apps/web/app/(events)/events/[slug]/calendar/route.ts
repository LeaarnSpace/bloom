import { notFound } from "next/navigation";
import { eventCalendarFile } from "@/events/lib/ics";
import { lagosToday } from "@/events/lib/listing";
import { withBase } from "@/events/lib/paths";
import { services } from "@/events/services";

// "+ Add to calendar": one occurrence as an .ics file.
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const date = new URL(request.url).searchParams.get("date") ?? "";
  const found = await services().events.getBySlug(slug, lagosToday(), 60);
  if (!found || !found.dates.includes(date)) notFound();

  const url = new URL(withBase(`/${slug}?date=${date}`), request.url).toString();
  return new Response(eventCalendarFile(found.event, date, url), {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="${slug}-${date}.ics"`,
      "cache-control": "no-store",
    },
  });
}
