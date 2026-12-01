import type { BloomEvent, LocalDate } from "@bloom/core";
import type { ShownAd } from "@/events/lib/ad-urls";
import { WarmBrowse } from "./Browse";
import { BloomSection, WarmPage } from "./Shell";

// The warm What's on page. The frame is drawn on the server; the listing
// (WarmBrowse) gets the upcoming events and does every view in the browser.
export function WarmLanding({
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
    <WarmPage search={search}>
      <WarmBrowse events={events} today={today} ad={ad} />
      <BloomSection />
    </WarmPage>
  );
}
