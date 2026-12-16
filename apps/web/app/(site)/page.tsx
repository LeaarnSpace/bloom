import { firstParam } from "@bloom/core";
import { getActiveDesign } from "@bloom/designs/server";
import { TrackView } from "@bloom/tracking/client";
import { openCategories } from "@/activities/lib/catalogue";
import { contactEmail } from "@/lib/contact";
import { providerAppUrl } from "@/lib/provider-app";
import { sharePreview } from "@/lib/share-preview";
import { siteMode } from "@/lib/site-mode";
import { services } from "@/services";
import { setDesign } from "@/lib/design-actions";
import { joinWaitlist } from "./waitlist";

export const metadata = sharePreview({ url: "/share/home.jpg", alt: "Bloom: Find what helps your child bloom" });

type Params = Record<string, string | string[] | undefined>;

export default async function Home({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;

  if (siteMode() === "coming-soon") {
    const [{ id, selected, options, ui }, open] = await Promise.all([getActiveDesign(), openCategories()]);
    return (
      <ui.ComingSoon
        signup={{ action: joinWaitlist, joined: firstParam(params.joined) === "1" }}
        designSwitcher={{ options, selected, activeId: id, action: setDesign }}
        contactEmail={contactEmail()}
        providerAppUrl={providerAppUrl()}
        openCategories={open}
      />
    );
  }

  const text = firstParam(params.q);
  const city = firstParam(params.city);

  const [{ ui }, result] = await Promise.all([
    getActiveDesign(),
    services.listingSearch.search({ text, city, sort: "newest" }),
  ]);

  return (
    <>
      <ui.SearchBar value={{ text, city }} cities={result.facets.city?.map((f) => f.value) ?? []} />
      <ui.ListingList listings={result.items} total={result.total} />
      <TrackView events={result.items.map((l) => ({ name: "listing_impression", listingId: l.id }))} />
    </>
  );
}
