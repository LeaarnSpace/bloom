import { notFound } from "next/navigation";
import { eventCalendarFile } from "@/lib/ics";
import { lagosToday } from "@/lib/listing";
import { withBase } from "@/lib/paths";
import { siteUrl } from "@/lib/site";
import { services } from "@/services";

// "+ Add to calendar": one occurrence as an .ics file.
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const date = new URL(request.url).searchParams.get("date") ?? "";
  const found = await services().events.getBySlug(slug, lagosToday(), 60);
  if (!found || !found.dates.includes(date)) notFound();

  // The address people use (bloom.ng/events/...), not this app's own domain.
  const url = new URL(withBase(`/${slug}?date=${date}`), siteUrl.home()).toString();
  return new Response(eventCalendarFile(found.event, date, url), {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="${slug}-${date}.ics"`,
      "cache-control": "no-store",
    },
  });
}
