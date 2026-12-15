import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CleanDetail } from "@/events/designs/clean/Detail";
import { WarmDetail } from "@/events/designs/warm/Detail";
import type { EventsDesign } from "@/events/lib/design";
import { loadEventPage } from "@/events/lib/event";
import { SHARE_IMAGE, shareDetails, shareImageUrl, shareLine } from "@/events/lib/share";

type Props = { params: Promise<{ design: EventsDesign; slug: string }> };

// Each event page is built on its first visit and kept, like the listing
// (see ../page.tsx). ?date= is read in the browser.
export const revalidate = 3600;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await loadEventPage((await params).slug);
  if (!page) return {};
  const { title, summary, slug, updatedAt } = page.event;
  const details = shareLine(shareDetails(page.event));
  return {
    title,
    description: summary,
    // What chat apps and social sites show for a shared link: the picture (dates,
    // location, price), then the title, summary and bloom.ng.
    openGraph: {
      type: "website",
      siteName: "Bloom",
      locale: "en_NG",
      title,
      description: summary,
      images: [
        { url: shareImageUrl(slug, updatedAt), ...SHARE_IMAGE, type: "image/jpeg", alt: `${title}: ${details}` },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function EventPage({ params }: Props) {
  const { design, slug } = await params;
  const page = await loadEventPage(slug);
  if (!page) notFound();
  return design === "warm" ? <WarmDetail page={page} /> : <CleanDetail page={page} />;
}
