import type { ListingSeed } from "@/events/components/useListing";
import { SearchMeta } from "@/events/components/SearchMeta";
import type { ShownAd } from "@/events/lib/ad-urls";
import { WarmBrowse } from "./Browse";
import { WarmPage } from "@/site/designs/warm/Shell";
import { BloomSection } from "./Bloom";

// The warm What's on page. The frame is drawn on the server; the listing
// (WarmBrowse) starts from the server's first view and does the rest in the browser.
export function WarmLanding({ seed, ad }: { seed: ListingSeed; ad: ShownAd | null }) {
  return (
    <WarmPage>
      <SearchMeta />
      <WarmBrowse seed={seed} ad={ad} />
      <BloomSection />
    </WarmPage>
  );
}
