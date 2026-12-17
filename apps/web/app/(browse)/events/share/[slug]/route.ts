import { findEvent } from "@/events/lib/event";
import { shareImage } from "@/events/lib/share-image";

// An event's preview picture, shown by WhatsApp, Facebook, X and others under
// its link (see generateMetadata on the event page). Made on the first request
// and kept like the pages; an event change refreshes it (app/api/revalidate).
// Outside [design] because those addresses are internal (see proxy.ts).
export const dynamic = "force-static";
// Kept until the event changes: the events tag (app/api/revalidate) drops
// it, and its cached lookups' own time limit still applies.
export const revalidate = false;
export const generateStaticParams = () => [];

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const found = await findEvent((await params).slug);
  if (!found) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(await shareImage(found.event)), { headers: { "Content-Type": "image/jpeg" } });
}
