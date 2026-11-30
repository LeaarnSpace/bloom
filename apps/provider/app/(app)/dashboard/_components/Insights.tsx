import { BarList, Card, CardHeading, LockedCard, TrendChart, formatShortDay, localDay } from "@bloom/app-ui";
import {
  emptyCounts,
  type Enquiry,
  type EventCounts,
  type Lead,
  type Listing,
  type LocalDateRange,
  type ProviderStatsSummary,
} from "@bloom/core";
import { LEAD_INTENT } from "@/lib/enquiry-view";
import s from "../dashboard.module.css";

const INTENT_ORDER = ["interested", "request_info", "book_trial", "join_waitlist"] as const;

// The Pro dashboard blocks (Figma 851:17042 shows them locked on Free): the
// enrolment funnel with daily views, parent interest with daily contact taps,
// and the two blocks that have no data source yet.
export function Insights({
  stats,
  range,
  listing,
  listings,
  enquiries,
  leads,
}: {
  stats: ProviderStatsSummary;
  range: LocalDateRange;
  listing?: Listing;
  listings: Listing[];
  enquiries: Enquiry[];
  leads: Lead[];
}) {
  const inRange = (iso: string) => {
    const day = localDay(iso, range.timeZone);
    return day >= range.from && day <= range.to;
  };
  const forListing = <T extends { listingId: string }>(rows: T[]) =>
    listing ? rows.filter((r) => r.listingId === listing.id) : rows;
  const counts: EventCounts = listing
    ? (stats.byListing.find((b) => b.listingId === listing.id)?.counts ?? emptyCounts())
    : (Object.fromEntries(Object.entries(stats.totals).map(([k, v]) => [k, v.count])) as EventCounts);
  const trials = forListing(enquiries).filter((e) => e.status === "trial_agreed" && inRange(e.updatedAt)).length;
  const rangeLeads = forListing(leads).filter((l) => inRange(l.at));
  const titles = new Map(listings.map((l) => [l.id, l.title]));
  const daily = (pick: (c: EventCounts) => number) =>
    stats.daily.map((d) => ({ key: d.date, label: formatShortDay(d.date), value: pick(d.counts) }));
  const scope = listing ? "All listings (daily figures are not split by listing yet)." : undefined;

  return (
    <>
      <div className={s.two}>
        <Card variant="panel" className={s.panel}>
          <CardHeading eyebrow="INSIGHTS" title="How parents move to enrolment" as="h3" size="sm" />
          <BarList
            label="Steps from search to trial"
            tone="green"
            items={[
              { key: "seen", label: "Saw you in search", value: counts.listing_impression },
              { key: "listing", label: "Opened a listing", value: counts.listing_view },
              { key: "profile", label: "Opened your profile", value: counts.provider_page_view },
              { key: "contact", label: "Contacted you", value: counts.contact_click },
              { key: "trial", label: "Agreed a trial", value: trials },
            ]}
          />
          <p className={s.note}>Saves and enrolments are not tracked yet.</p>
          <TrendChart
            title="Listing and profile views per day"
            valueName="views"
            tone="green"
            data={daily((c) => c.listing_view + c.provider_page_view)}
          />
          {scope && <p className={s.note}>{scope}</p>}
        </Card>
        <Card variant="panel" className={s.panel}>
          <CardHeading eyebrow="PARENT INTEREST" title="Interest and waitlist" as="h3" size="sm" />
          <h4 className={s.subhead}>What parents asked for</h4>
          <BarList
            label="Leads by what the parent asked for"
            tone="blue"
            emptyText="No leads in this period."
            items={INTENT_ORDER.map((intent) => ({
              key: intent,
              label: LEAD_INTENT[intent].label,
              value: rangeLeads.filter((l) => l.intent === intent).length,
            }))}
          />
          {!listing && listings.length > 1 && (
            <>
              <h4 className={s.subhead}>Contact taps by listing</h4>
              <BarList
                label="Contact taps by listing"
                tone="blue"
                items={stats.byListing
                  .filter((b) => titles.has(b.listingId))
                  .map((b) => ({ key: b.listingId, label: titles.get(b.listingId)!, value: b.counts.contact_click }))
                  .sort((a, b) => b.value - a.value)}
              />
            </>
          )}
          <TrendChart
            title="Parents who contacted you, per day"
            valueName="contact taps"
            tone="blue"
            data={daily((c) => c.contact_click)}
          />
          {scope && <p className={s.note}>{scope}</p>}
        </Card>
      </div>
      <div className={s.two}>
        <LockedCard
          locked={false}
          eyebrow="UNMET DEMAND"
          title="What parents near you cannot find"
          action={<p className={s.note}>No data yet: Bloom does not record parents’ searches yet.</p>}
        >
          Searches with few or no matching listings.
        </LockedCard>
        <LockedCard
          locked={false}
          eyebrow="BENCHMARKING"
          title="How you compare"
          action={<p className={s.note}>No data yet: comparisons with nearby providers are not built yet.</p>}
        >
          Your fee and profile against similar providers within 5 km.
        </LockedCard>
      </div>
    </>
  );
}
