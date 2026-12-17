import type { ListingSeed } from "@/events/components/useListing";
import { SearchMeta } from "@/events/components/SearchMeta";
import type { ShownAd } from "@/events/lib/ad-urls";
import { siteUrl } from "@/site/lib/site";
import { CleanBrowse } from "./Browse";
import { CleanPage } from "@/site/designs/clean/Shell";
import { BloomHero, ProviderCta } from "./Bloom";

// The clean What's on page. The frame is drawn on the server; the listing
// (CleanBrowse) starts from the server's first view and does the rest in the browser.
export function CleanLanding({ seed, ad }: { seed: ListingSeed; ad: ShownAd | null }) {
  return (
    <CleanPage>
      <SearchMeta />
      <CleanBrowse seed={seed} ad={ad} listEvent={siteUrl.listEvent()} />
      <BloomHero />
      <ProviderCta />
    </CleanPage>
  );
}
