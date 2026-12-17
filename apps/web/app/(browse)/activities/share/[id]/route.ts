import { activityImage } from "@/activities/lib/share-picture";

// An activity's preview picture, shown by chat and social apps under its link.
// Made on the first request and kept, like an event's (../../../events/share).
export const dynamic = "force-static";
// Kept until the activity changes: the activities tag (app/api/revalidate)
// drops it, and its cached lookups' own time limit still applies.
export const revalidate = false;
export const generateStaticParams = () => [];

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const image = await activityImage((await params).id);
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(image), { headers: { "Content-Type": "image/jpeg" } });
}
