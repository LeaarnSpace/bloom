import { CleanLanding } from "@/events/designs/clean/Landing";
import { WarmLanding } from "@/events/designs/warm/Landing";
import { adFor, houseAd } from "@/events/lib/ads";
import { LAYOUTS } from "@/events/lib/browse";
import { loadCatalogue } from "@/events/lib/catalogue";
import type { EventsDesign } from "@/events/lib/design";
import { firstView, lagosToday } from "@/events/lib/listing";

// Built once per design and kept (served as a static file): an event or ad
// change refreshes it straight away (app/api/revalidate), and it is rebuilt
// at least hourly so "today" moves on. The server draws the first view only;
// other views and searches are worked out in the browser.
export const revalidate = 3600;

export default async function WhatsOnPage({ params }: { params: Promise<{ design: EventsDesign }> }) {
  const { design } = await params;
  const today = lagosToday();
  // Both designs show today's ad in the same place (under the Spotlight cards);
  // with none live, Bloom's own "Place your ad here" banner.
  const [events, sponsored] = await Promise.all([loadCatalogue(today), adFor("events_listing", today)]);
  const ad = sponsored ?? houseAd();
  const seed = { today, listing: firstView(events, LAYOUTS[design], today) };
  return design === "warm" ? <WarmLanding seed={seed} ad={ad} /> : <CleanLanding seed={seed} ad={ad} />;
}
