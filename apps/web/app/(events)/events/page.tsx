import type { Metadata } from "next";
import { CleanLanding } from "@/events/designs/clean/Landing";
import { WARM_LAYOUT, WarmLanding } from "@/events/designs/warm/Landing";
import { adFor } from "@/events/lib/ads";
import { activeDesign } from "@/events/lib/design";
import { loadListing, SHOW_ALL } from "@/events/lib/listing";
import { parseParams, type SearchParams } from "@/events/lib/params";

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const { text } = parseParams(await searchParams);
  return text ? { title: `Results for “${text}”`, robots: { index: false } } : {};
}

export default async function WhatsOnPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = parseParams(await searchParams);
  const design = await activeDesign();
  if (design === "warm") {
    // Only the warm design has an ad slot.
    const [listing, ad] = await Promise.all([loadListing(params, WARM_LAYOUT), adFor("events_listing")]);
    return <WarmLanding params={params} listing={listing} ad={ad} />;
  }
  return <CleanLanding params={params} listing={await loadListing(params, SHOW_ALL)} />;
}
