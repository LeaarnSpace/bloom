import type { LocalDate } from "@bloom/core";
import { adFor, houseAd } from "@/events/lib/ads";
import { LAYOUTS } from "@/events/lib/browse";
import { loadCatalogue } from "@/events/lib/catalogue";
import type { EventsDesign } from "@/events/lib/design";
import { firstView } from "@/events/lib/listing";
import { paramsFrom } from "@/events/lib/params";
import { CleanLanding } from "./clean/Landing";
import { WarmLanding } from "./warm/Landing";

/** The What's on page in a design, starting on the view `search` asks for (the default one without it). */
export async function WhatsOn({
  design,
  today,
  search = "",
}: {
  design: EventsDesign;
  today: LocalDate;
  search?: string;
}) {
  // Both designs show today's ad in the same place (under the Spotlight cards);
  // with none live, Bloom's own "Place your ad here" banner.
  const [events, sponsored] = await Promise.all([loadCatalogue(today), adFor("events_listing", today)]);
  const ad = sponsored ?? houseAd();
  const params = paramsFrom(new URLSearchParams(search));
  const seed = { today, search, listing: firstView(events, LAYOUTS[design], today, params) };
  return design === "warm" ? <WarmLanding seed={seed} ad={ad} /> : <CleanLanding seed={seed} ad={ad} />;
}
