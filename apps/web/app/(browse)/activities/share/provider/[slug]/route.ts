import { loadProviderPage } from "@/activities/lib/detail";
import { artworkImage } from "@/site/lib/share-image";

// The preview picture for a provider's page.
export const dynamic = "force-static";
// Kept until its provider changes: the activities tag (app/api/revalidate)
// drops it, and its cached lookups' own time limit still applies.
export const revalidate = false;
export const generateStaticParams = () => [];

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const page = await loadProviderPage((await params).slug);
  if (!page) return new Response("Not found", { status: 404 });
  const { name, place } = page.provider;
  const image = await artworkImage({ lead: "Activities for kids by", headline: name, line: place });
  return new Response(Buffer.from(image), { headers: { "Content-Type": "image/jpeg" } });
}
