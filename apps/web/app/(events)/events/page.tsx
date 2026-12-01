import type { Metadata } from "next";
import { CleanLanding } from "@/events/designs/clean/Landing";
import { WarmLanding } from "@/events/designs/warm/Landing";
import { adFor } from "@/events/lib/ads";
import { loadCatalogue } from "@/events/lib/catalogue";
import { activeDesign } from "@/events/lib/design";
import { lagosToday } from "@/events/lib/listing";
import { parseParams, type SearchParams } from "@/events/lib/params";

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const { text } = parseParams(await searchParams);
  return text ? { title: `Results for “${text}”`, robots: { index: false } } : {};
}

// The upcoming events go to the browser once (from the cached copy, see
// catalogue.ts); every date view and filter after that is worked out there.
export default async function WhatsOnPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { text } = parseParams(await searchParams);
  const today = lagosToday();
  const design = await activeDesign();
  if (design === "warm") {
    // Only the warm design has an ad slot.
    const [events, ad] = await Promise.all([loadCatalogue(today), adFor("events_listing", today)]);
    return <WarmLanding search={text} events={events} today={today} ad={ad} />;
  }
  return <CleanLanding search={text} events={await loadCatalogue(today)} today={today} />;
}
