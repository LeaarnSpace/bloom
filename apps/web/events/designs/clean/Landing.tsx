import type { BloomEvent, LocalDate } from "@bloom/core";
import { CleanBrowse } from "./Browse";
import { BloomHero, CleanPage, ProviderCta } from "./Shell";

// The clean What's on page. The frame is drawn on the server; the listing
// (CleanBrowse) gets the upcoming events and does every view in the browser.
export function CleanLanding({ search, events, today }: { search?: string; events: BloomEvent[]; today: LocalDate }) {
  return (
    <CleanPage search={search}>
      <CleanBrowse events={events} today={today} />
      <BloomHero />
      <ProviderCta />
    </CleanPage>
  );
}
