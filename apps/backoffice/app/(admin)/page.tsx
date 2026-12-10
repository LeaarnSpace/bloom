import type { Metadata } from "next";
import Link from "next/link";
import {
  addDays,
  adState,
  clickRate,
  eachLocalDate,
  EVENT_STATUSES,
  type BloomEvent,
  type EventStatus,
  lastLocalDays,
  localDate,
  PLATFORM_TIME_ZONE,
  type LocalDate,
  firstParam,
} from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { EVENT_STATUS_LABELS, splitPast } from "@/lib/event-labels";
import { formatCount, formatLocalDay } from "@/lib/format";
import { STATUS_LABELS } from "@/lib/review";
import { adServices, eventServices, services } from "@/services";
import { Change, ClickableCard, FilterTabs, NavIcon, PageBody, PageHeader, StatCard, type NavIconName } from "@/ui";
import { ActivityCard, type ActivityView } from "./_dashboard/ActivityCard";
import { StatusCard, type StatusTone } from "./_dashboard/StatusCard";
import { AdStateBadge } from "./ads/AdStateBadge";
import s from "./_dashboard/dashboard.module.css";

export const metadata: Metadata = { title: "Overview · Bloom back office" };

const EVENT_TONES: Record<EventStatus, StatusTone> = {
  approved: "green",
  pending: "amber",
  removed: "grey",
  rejected: "red",
};

const RANGES = [7, 30, 90] as const;
const DEFAULT_RANGE = 30;
// Rows in the "Waiting for review" (longest waiting first) and "Ad performance" cards, so the whole
// dashboard fits on a laptop screen without scrolling.
const QUEUE_ROWS = 4;
const AD_ROWS = 4;

const lagosHour = new Intl.DateTimeFormat("en-GB", { timeZone: PLATFORM_TIME_ZONE, hour: "numeric", hourCycle: "h23" });

function greeting(name: string, now = new Date()) {
  const hour = Number(lagosHour.format(now));
  const part = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const first = name.includes("@") ? "" : name.split(/\s+/)[0];
  return `Good ${part}${first ? `, ${first}` : ""}`;
}

// Records per Lagos day, for each day in `dates` (oldest first).
function perDay(dates: LocalDate[], instants: string[]): number[] {
  const counts = new Map<LocalDate, number>();
  for (const at of instants) {
    const day = localDate(new Date(at), PLATFORM_TIME_ZONE);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return dates.map((d) => counts.get(d) ?? 0);
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
function waitingFor(since: string, now = Date.now()) {
  const days = Math.floor((now - Date.parse(since)) / MS_PER_DAY);
  return days < 1 ? "today" : days === 1 ? "1 day" : `${days} days`;
}

interface QueueItem {
  key: string;
  kind: "Provider" | "Listing" | "Event" | "Ad";
  icon: NavIconName;
  title: string;
  detail?: string;
  since: string;
  href: string;
}

type Params = Record<string, string | string[] | undefined>;

export default async function OverviewPage({ searchParams }: { searchParams: Promise<Params> }) {
  const admin = await requireAdmin();
  const requested = Number(firstParam((await searchParams).days));
  const days = RANGES.find((r) => r === requested) ?? DEFAULT_RANGE;
  const range = lastLocalDays(days, PLATFORM_TIME_ZONE);
  const dates = eachLocalDate(range);
  // The same number of days just before, for the ▲/▼ changes.
  const before = { ...range, from: addDays(range.from, -days), to: addDays(range.from, -1) };
  const today = localDate(new Date(), PLATFORM_TIME_ZONE);
  const period = `last ${days} days`;

  const { events, eventReports } = eventServices();
  const { ads, adStats } = adServices();
  // Every read at once.
  const [
    stats,
    eventsByStatus,
    openReports,
    allAds,
    adDays,
    pendingProviders,
    pendingListings,
    statsBefore,
    adDaysBefore,
  ] = await Promise.all([
    services.platformStats.overview(range),
    Promise.all(EVENT_STATUSES.map((st) => events.listByStatus(st))),
    eventReports.openCounts(),
    ads.list(),
    adStats.dailyTotals(range.from, range.to),
    services.providers.listByStatus("pending"),
    services.listings.listByStatus("pending"),
    services.platformStats.overview(before),
    adStats.dailyTotals(before.from, before.to),
  ]);
  const { totals, daily, providersByStatus, listingsByStatus } = stats;
  // Per status, only events still to happen (as on the Events page); ended ones
  // are counted once, as Past, so they don't sit in the queue or "Live events".
  const { current: currentEvents, past: pastEvents } = splitPast(eventsByStatus.flat(), today);
  const eventCount = Object.fromEntries(
    EVENT_STATUSES.map((st) => [st, currentEvents.filter((e) => e.status === st)]),
  ) as Record<EventStatus, BloomEvent[]>;
  const newEvents = perDay(
    dates,
    eventsByStatus.flat().map((e) => e.createdAt),
  );
  const newEventTotal = newEvents.reduce((a, b) => a + b, 0);
  const newEventsBefore = perDay(
    eachLocalDate(before),
    eventsByStatus.flat().map((e) => e.createdAt),
  ).reduce((a, b) => a + b, 0);

  // Ads: totals per day for the range, and per ad for the ads that ran in it.
  const adByDay = new Map(adDays.map((d) => [d.date, d]));
  const adViews = dates.map((d) => adByDay.get(d)?.impressions ?? 0);
  const adClicks = dates.map((d) => adByDay.get(d)?.clicks ?? 0);
  const adTotals = { impressions: adViews.reduce((a, b) => a + b, 0), clicks: adClicks.reduce((a, b) => a + b, 0) };
  const adViewsBefore = adDaysBefore.reduce((a, d) => a + d.impressions, 0);
  const pendingAds = allAds.filter((ad) => ad.status === "pending");
  const liveAds = allAds.filter((ad) => adState(ad, today) === "live");
  const ranInRange = allAds.filter(
    (ad) => (ad.status === "approved" || ad.status === "paused") && ad.startsOn <= range.to && ad.endsOn >= range.from,
  );
  const adRows = (
    await Promise.all(
      ranInRange.map(async (ad) => {
        const inRange = (await adStats.daily(ad.id)).filter((d) => d.date >= range.from && d.date <= range.to);
        const impressions = inRange.reduce((a, d) => a + d.impressions, 0);
        const clicks = inRange.reduce((a, d) => a + d.clicks, 0);
        return { ad, impressions, clicks };
      }),
    )
  )
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, AD_ROWS);

  // Everything waiting for a decision, longest waiting first.
  const queue: QueueItem[] = [
    ...pendingProviders.map((p): QueueItem => ({
      key: `p${p.id}`,
      kind: "Provider",
      icon: "providers",
      title: p.name,
      detail: p.city,
      since: p.verificationSubmittedAt ?? p.createdAt,
      href: `/providers/${p.id}`,
    })),
    ...pendingListings.map((l): QueueItem => ({
      key: `l${l.id}`,
      kind: "Listing",
      icon: "listings",
      title: l.title,
      detail: l.city,
      since: l.updatedAt,
      href: `/listings/${l.id}`,
    })),
    ...eventCount.pending.map((e): QueueItem => ({
      key: `e${e.id}`,
      kind: "Event",
      icon: "events",
      title: e.title,
      detail: formatLocalDay(e.startDate),
      since: e.createdAt,
      href: `/events/${e.id}`,
    })),
    ...pendingAds.map((a): QueueItem => ({
      key: `a${a.id}`,
      kind: "Ad",
      icon: "ads",
      title: a.name,
      detail: `${formatLocalDay(a.startsOn)} to ${formatLocalDay(a.endsOn)}`,
      since: a.createdAt,
      href: `/ads/${a.id}`,
    })),
  ].sort((a, b) => a.since.localeCompare(b.since));
  const reportedEvents = Object.keys(openReports);
  const openReportCount = Object.values(openReports).reduce((a, b) => a + b, 0);
  const queueHref =
    pendingProviders.length > 0
      ? "/providers?status=pending"
      : pendingListings.length > 0
        ? "/listings?status=pending"
        : eventCount.pending.length > 0
          ? "/events"
          : pendingAds.length > 0
            ? "/ads?state=pending"
            : "/events?status=all";

  const span = `${days} days`;

  const activity: ActivityView[] = [
    {
      key: "signups",
      label: "Sign-ups",
      href: "/providers?status=all",
      linkLabel: "Providers",
      series: [
        { key: "providers", label: "New providers", tone: "blue", values: daily.map((d) => d.newProviders) },
        { key: "listings", label: "New listings", tone: "purple", values: daily.map((d) => d.newListings) },
        { key: "events", label: "New events", tone: "amber", values: newEvents },
      ],
    },
    {
      key: "visits",
      label: "Visits",
      href: "/listings?status=approved",
      linkLabel: "Listings",
      series: [
        { key: "listing", label: "Listing views", tone: "green", values: daily.map((d) => d.events.listing_view) },
        {
          key: "provider",
          label: "Provider page views",
          tone: "blue",
          values: daily.map((d) => d.events.provider_page_view),
        },
        { key: "enquiries", label: "Enquiries", tone: "amber", values: daily.map((d) => d.events.contact_click) },
      ],
    },
    {
      key: "ads",
      label: "Ads",
      href: "/ads",
      linkLabel: "Ads",
      series: [
        { key: "views", label: "Ad views", tone: "blue", values: adViews },
        { key: "clicks", label: "Ad clicks", tone: "red", values: adClicks },
      ],
    },
  ];

  return (
    <>
      <PageHeader
        title="Overview"
        description={`${greeting(admin.name || admin.email)} · ${formatLocalDay(range.from)} to ${formatLocalDay(range.to)}, Lagos time`}
        actions={
          <FilterTabs
            label="Date range"
            tabs={RANGES.map((r) => ({
              href: r === DEFAULT_RANGE ? "/" : `/?days=${r}`,
              label: `${r} days`,
              current: r === days,
            }))}
          />
        }
      />
      <PageBody>
        <div className={s.dashboard}>
          <div className={s.metrics} role="group" aria-label="Key numbers">
            <StatCard
              label="Approved providers"
              value={formatCount(providersByStatus.approved)}
              tone="blue"
              trend={daily.map((d) => d.newProviders)}
              href="/providers?status=approved"
              change={
                <Change
                  current={totals.newProviders}
                  previous={statsBefore.totals.newProviders}
                  what="New providers"
                  period={span}
                />
              }
            />
            <StatCard
              label="Live listings"
              value={formatCount(listingsByStatus.approved)}
              tone="purple"
              trend={daily.map((d) => d.newListings)}
              href="/listings?status=approved"
              change={
                <Change
                  current={totals.newListings}
                  previous={statsBefore.totals.newListings}
                  what="New listings"
                  period={span}
                />
              }
            />
            <StatCard
              label="Live events"
              value={formatCount(eventCount.approved.length)}
              tone="amber"
              trend={newEvents}
              href="/events?status=approved"
              change={<Change current={newEventTotal} previous={newEventsBefore} what="Events added" period={span} />}
            />
            <StatCard
              label="Live ads"
              value={formatCount(liveAds.length)}
              tone="red"
              trend={adViews}
              href="/ads?state=live"
              change={<Change current={adTotals.impressions} previous={adViewsBefore} what="Ad views" period={span} />}
            />
          </div>

          <div className={s.row}>
            <ActivityCard
              days={dates.map((d) => ({ key: d, label: formatLocalDay(d) }))}
              views={activity}
              period={period}
            />
            <div className={s.side}>
              <StatusCard
                id="provider-status"
                title="Provider status"
                href="/providers?status=all"
                rows={(["approved", "pending", "rejected"] as const).map((st) => ({
                  key: st,
                  label: STATUS_LABELS[st],
                  count: providersByStatus[st],
                  href: `/providers?status=${st}`,
                  tone: st === "approved" ? "green" : st === "pending" ? "amber" : "red",
                }))}
              />
              <StatusCard
                id="listing-status"
                title="Listing status"
                href="/listings?status=all"
                rows={(["approved", "pending", "draft", "rejected"] as const).map((st) => ({
                  key: st,
                  label: STATUS_LABELS[st],
                  count: listingsByStatus[st],
                  href: `/listings?status=${st}`,
                  tone: st === "approved" ? "green" : st === "pending" ? "amber" : st === "draft" ? "grey" : "red",
                }))}
              />
              <StatusCard
                id="event-status"
                title="Event status"
                href="/events?status=all"
                rows={[
                  ...EVENT_STATUSES.map((st) => ({
                    key: st,
                    label: EVENT_STATUS_LABELS[st],
                    count: eventCount[st].length,
                    href: `/events?status=${st}`,
                    tone: EVENT_TONES[st],
                  })),
                  { key: "past", label: "Past", count: pastEvents.length, href: "/events?status=past", tone: "grey" },
                ]}
              />
            </div>
          </div>

          <div className={s.pair}>
            <ClickableCard href={queueHref} aria-labelledby="queue">
              <div className={s.cardHead}>
                <h2 id="queue" className={s.cardTitle}>
                  Waiting for review <span className={s.cardSub}>· {formatCount(queue.length)}</span>
                </h2>
                <Link href={queueHref} className={s.headLink}>
                  View all
                  <NavIcon name="arrow" size={14} />
                </Link>
              </div>
              <ul className={s.list}>
                {openReportCount > 0 && (
                  <li>
                    <Link
                      href={reportedEvents.length === 1 ? `/events/${reportedEvents[0]}#reports` : "/events?status=all"}
                      className={s.item}
                    >
                      <span className={`${s.itemIcon} ${s.red}`}>
                        <NavIcon name="alert" size={16} />
                      </span>
                      <span className={s.itemText}>
                        <span className={s.itemTitle}>
                          {formatCount(openReportCount)} open {openReportCount === 1 ? "report" : "reports"} from
                          parents
                        </span>
                        <span className={s.itemDetail}>
                          On {formatCount(reportedEvents.length)} {reportedEvents.length === 1 ? "event" : "events"}
                        </span>
                      </span>
                      <span className={s.itemAction}>Look into it</span>
                    </Link>
                  </li>
                )}
                {queue.slice(0, QUEUE_ROWS).map((q) => (
                  <li key={q.key}>
                    <Link href={q.href} className={s.item}>
                      <span className={`${s.itemIcon} ${s.amber}`}>
                        <NavIcon name={q.icon} size={16} />
                      </span>
                      <span className={s.itemText}>
                        <span className={s.itemTitle}>{q.title}</span>
                        <span className={s.itemDetail}>
                          {q.kind}
                          {q.detail ? ` · ${q.detail}` : ""} · waiting {waitingFor(q.since)}
                        </span>
                      </span>
                      <span className={s.itemAction}>Review</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {queue.length === 0 && openReportCount === 0 && (
                <p className={s.allClear}>
                  <span className={s.allClearIcon}>
                    <NavIcon name="check" size={16} />
                  </span>
                  All caught up. Nothing is waiting for you.
                </p>
              )}
            </ClickableCard>

            <ClickableCard href="/ads" aria-labelledby="ad-performance">
              <div className={s.cardHead}>
                <h2 id="ad-performance" className={s.cardTitle}>
                  Ad performance <span className={s.cardSub}>· {period}</span>
                </h2>
                <Link href="/ads" className={s.headLink}>
                  Manage ads
                  <NavIcon name="arrow" size={14} />
                </Link>
              </div>
              {adRows.length === 0 ? (
                <p className={s.allClear}>No ads ran in this period.</p>
              ) : (
                <div className={s.tableWrap}>
                  <table className={s.table}>
                    <thead>
                      <tr>
                        <th scope="col">Ad</th>
                        <th scope="col">Status</th>
                        <th scope="col">Views</th>
                        <th scope="col">Clicks</th>
                        <th scope="col">Click rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adRows.map(({ ad, impressions, clicks }) => (
                        <tr key={ad.id}>
                          <th scope="row">
                            <Link href={`/ads/${ad.id}`}>{ad.name}</Link>
                          </th>
                          <td>
                            <AdStateBadge ad={ad} today={today} />
                          </td>
                          <td>{formatCount(impressions)}</td>
                          <td>{formatCount(clicks)}</td>
                          <td>{clickRate({ impressions, clicks })}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </ClickableCard>
          </div>
        </div>
      </PageBody>
    </>
  );
}
