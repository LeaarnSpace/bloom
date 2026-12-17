import { categoryBySlug } from "@bloom/core";
import { ALL, categoryShareText } from "@/activities/lib/share";
import { artworkImage } from "@/site/lib/share-image";

// The preview picture for /activities ("all") and each category's page.
export const dynamic = "force-static";
// Uses no data, so it is made once and kept.
export const revalidate = false;
export const generateStaticParams = () => [];

export async function GET(_request: Request, { params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const found = categoryBySlug(category);
  if (!found && category !== ALL) return new Response("Not found", { status: 404 });
  const image = await artworkImage(categoryShareText(found?.slug));
  return new Response(Buffer.from(image), { headers: { "Content-Type": "image/jpeg" } });
}
