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
  // Both designs show today's ad in the same place (under the Spotlight cards).
  const [design, events, ad] = await Promise.all([
    activeDesign(),
    loadCatalogue(today),
    adFor("events_listing", today),
  ]);
  const Landing = design === "warm" ? WarmLanding : CleanLanding;
  return <Landing search={text} events={events} today={today} ad={ad} />;
}
