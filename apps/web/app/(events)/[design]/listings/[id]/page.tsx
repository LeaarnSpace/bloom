import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Tracker, TrackView } from "@bloom/tracking/client";
import { CleanActivity } from "@/activities/designs/clean/Activity";
import { WarmActivity } from "@/activities/designs/warm/Activity";
import { loadActivityPage } from "@/activities/lib/detail";
import { activityImageUrl, activityShareDetails } from "@/activities/lib/share";
import type { EventsDesign } from "@/events/lib/design";
import { shareLine } from "@/events/lib/share";
import { sharePreview } from "@/lib/share-preview";

// Built on its first visit and kept, like the activities page.
export const revalidate = 3600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ design: EventsDesign; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await loadActivityPage((await params).id);
  if (!page) return {};
  return {
    title: page.card.title,
    description: page.description,
    ...sharePreview({
      title: page.card.title,
      url: activityImageUrl(page.card.id, page.updatedAt),
      alt: `${page.card.title}: ${shareLine(activityShareDetails(page.card))}`,
    }),
  };
}

export default async function Page({ params }: Props) {
  const { design, id } = await params;
  const page = await loadActivityPage(id);
  if (!page) notFound();
  return (
    <>
      {design === "warm" ? <WarmActivity page={page} /> : <CleanActivity page={page} />}
      {/* Views and contact clicks, for the provider's own numbers. */}
      <Tracker />
      <TrackView events={[{ name: "listing_view", listingId: page.card.id }]} />
    </>
  );
}
