import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CleanDetail } from "@/events/designs/clean/Detail";
import { WarmDetail } from "@/events/designs/warm/Detail";
import type { Design } from "@/site/lib/design";
import { loadEventPage } from "@/events/lib/event";
import { shareDetails, shareImageUrl } from "@/events/lib/share";
import { shareLine } from "@/site/lib/share";
import { sharePreview } from "@/lib/share-preview";

type Props = { params: Promise<{ design: Design; slug: string }> };

// Each event page is built on its first visit and kept, like the listing
// (see ../page.tsx). ?date= is read in the browser.
export const revalidate = 3600;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await loadEventPage((await params).slug);
  if (!page) return {};
  const { title, summary, slug, updatedAt } = page.event;
  return {
    title,
    description: summary,
    ...sharePreview({
      title,
      url: shareImageUrl(slug, updatedAt),
      alt: `${title}: ${shareLine(shareDetails(page.event))}`,
    }),
  };
}

export default async function EventPage({ params }: Props) {
  const { design, slug } = await params;
  const page = await loadEventPage(slug);
  if (!page) notFound();
  return design === "warm" ? <WarmDetail page={page} /> : <CleanDetail page={page} />;
}
