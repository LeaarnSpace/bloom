import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Tracker, TrackView } from "@bloom/tracking/client";
import { CleanProvider } from "@/activities/designs/clean/Provider";
import { WarmProvider } from "@/activities/designs/warm/Provider";
import { loadProviderPage } from "@/activities/lib/detail";
import { providerImageUrl } from "@/activities/lib/share";
import type { EventsDesign } from "@/events/lib/design";
import { sharePreview } from "@/lib/share-preview";

// Built on its first visit and kept, like the activities page.
export const revalidate = 3600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ design: EventsDesign; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await loadProviderPage((await params).slug);
  if (!page) return {};
  return {
    title: page.provider.name,
    description: page.provider.description,
    ...sharePreview({ title: page.provider.name, url: providerImageUrl(page.provider.slug), alt: page.provider.name }),
  };
}

export default async function Page({ params }: Props) {
  const { design, slug } = await params;
  const page = await loadProviderPage(slug);
  if (!page) notFound();
  return (
    <>
      {design === "warm" ? <WarmProvider page={page} /> : <CleanProvider page={page} />}
      {/* Views and contact clicks, for the provider's own numbers. */}
      <Tracker />
      <TrackView events={[{ name: "provider_page_view", providerId: page.provider.id }]} />
    </>
  );
}
