import type { BloomEvent, LocalDate } from "@bloom/core";
import type { ShownAd } from "@/events/lib/ad-urls";
import { siteUrl } from "@/events/lib/site";
import { CleanBrowse } from "./Browse";
import { BloomHero, CleanPage, ProviderCta } from "./Shell";

// The clean What's on page. The frame is drawn on the server; the listing
// (CleanBrowse) gets the upcoming events and does every view in the browser.
export function CleanLanding({
  search,
  events,
  today,
  ad,
}: {
  search?: string;
  events: BloomEvent[];
  today: LocalDate;
  /** The sponsored ad for today, if any is live. */
  ad: ShownAd | null;
}) {
  return (
    <CleanPage search={search}>
      <CleanBrowse events={events} today={today} ad={ad} listEvent={siteUrl.listEvent()} />
      <BloomHero />
      <ProviderCta />
    </CleanPage>
  );
}
