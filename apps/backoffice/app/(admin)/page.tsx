import type { Metadata } from "next";
import Link from "next/link";
import {
  addDays,
  adState,
  clickRate,
  eachLocalDate,
  lastLocalDays,
  localDate,
  PLATFORM_TIME_ZONE,
  type EventName,
  type PlatformDay,
} from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { firstParam } from "@/lib/data";
import { formatCount, formatLocalDay } from "@/lib/format";
import { LISTING_STATUSES, REVIEW_STATUSES, STATUS_LABELS } from "@/lib/review";
import { adServices, eventServices, services } from "@/services";
import {
  Card,
  CardHeader,
  DescriptionList,
  FilterTabs,
  NavIcon,
  Notice,
  PageBody,
  PageHeader,
  StatCard,
  StatGrid,
  TrendChart,
  type TrendDatum,
  type NavIconName,
} from "@/ui";
import s from "./overview.module.css";

export const metadata: Metadata = { title: "Overview · Bloom back office" };

const RANGES = [7, 30, 90] as const;
const DEFAULT_RANGE = 30;
// Ads ending within this many days are flagged, so renewals aren't missed.
const ENDING_SOON_DAYS = 3;

function series(daily: PlatformDay[], pick: (d: PlatformDay) => number): TrendDatum[] {
  return daily.map((d) => ({ key: d.date, label: formatLocalDay(d.date), value: pick(d) }));
}

const ENGAGEMENT: { event: EventName; label: string }[] = [
  { event: "listing_view", label: "Listing views" },
  { event: "provider_page_view", label: "Provider page views" },
  { event: "contact_click", label: "Enquiries (contact taps)" },
  { event: "listing_impression", label: "Listing impressions" },
];

const lagosHour = new Intl.DateTimeFormat("en-GB", { timeZone: PLATFORM_TIME_ZONE, hour: "numeric", hourCycle: "h23" });

function greeting(name: string, now = new Date()) {
  const hour = Number(lagosHour.format(now));
  const part = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const first = name.includes("@") ? "" : name.split(/\s+/)[0];
  return `Good ${part}${first ? `, ${first}` : ""}`;
}

interface Task {
  key: string;
  count: number;
  label: (n: number) => string;
  href: string;
  action: string;
  icon: NavIconName;
  tone: "amber" | "red" | "blue";
}

type Params = Record<string, string | string[] | undefined>;

export default async function OverviewPage({ searchParams }: { searchParams: Promise<Params> }) {
  const admin = await requireAdmin();
  const requested = Number(firstParam((await searchParams).days));
  const days = RANGES.find((r) => r === requested) ?? DEFAULT_RANGE;
  const range = lastLocalDays(days, PLATFORM_TIME_ZONE);
  const today = localDate(new Date(), PLATFORM_TIME_ZONE);

  const { events, eventReports } = eventServices();
  const { ads, adStats } = adServices();
  // Every read at once: platform stats, the event queues, reports and ads.
  const [stats, pendingEvents, liveEvents, openReports, allAds, adDays] = await Promise.all([
    services.platformStats.overview(range),
    events.listByStatus("pending"),
    events.listByStatus("approved"),
    eventReports.openCounts(),
    ads.list(),
    adStats.dailyTotals(range.from, range.to),
  ]);
  const { totals, daily } = stats;
  const hasEvents = Object.values(totals.events).some((n) => n > 0);

  const reportedEvents = Object.keys(openReports);
  const openReportCount = Object.values(openReports).reduce((a, b) => a + b, 0);
  const pendingAds = allAds.filter((ad) => ad.status === "pending");
  const endingSoon = allAds.filter(
    (ad) => adState(ad, today) === "live" && ad.endsOn <= addDays(today, ENDING_SOON_DAYS - 1),
  );
  const adViewsByDay = new Map(adDays.map((d) => [d.date, d]));
  const adTrend = eachLocalDate(range).map((date) => adViewsByDay.get(date)?.impressions ?? 0);
  const adTotals = adDays.reduce(
    (t, d) => ({ impressions: t.impressions + d.impressions, clicks: t.clicks + d.clicks }),
    {
      impressions: 0,
      clicks: 0,
    },
  );
  const waiting =
    stats.providersByStatus.pending + stats.listingsByStatus.pending + pendingEvents.length + pendingAds.length;

  const tasks = (
    [
      {
        key: "reports",
        count: openReportCount,
        label: (n) => `${n} open ${n === 1 ? "report" : "reports"} from parents`,
        href: reportedEvents.length === 1 ? `/events/${reportedEvents[0]}#reports` : "/events?status=all",
        action: "Look into it",
        icon: "alert",
        tone: "red",
      },
      {
        key: "providers",
        count: stats.providersByStatus.pending,
        label: (n) => `${n} ${n === 1 ? "provider" : "providers"} to approve`,
        href: "/providers?status=pending",
        action: "Review",
        icon: "providers",
        tone: "amber",
      },
      {
        key: "listings",
        count: stats.listingsByStatus.pending,
        label: (n) => `${n} ${n === 1 ? "listing" : "listings"} to approve`,
        href: "/listings?status=pending",
        action: "Review",
        icon: "listings",
        tone: "amber",
      },
      {
        key: "events",
        count: pendingEvents.length,
        label: (n) => `${n} ${n === 1 ? "event" : "events"} to approve`,
        href: "/events",
        action: "Review",
        icon: "events",
        tone: "amber",
      },
      {
        key: "ads",
        count: pendingAds.length,
        label: (n) => `${n} ${n === 1 ? "ad" : "ads"} to approve`,
        href: "/ads?state=pending",
        action: "Review",
        icon: "ads",
        tone: "amber",
      },
      {
        key: "ending",
        count: endingSoon.length,
        label: (n) => `${n} ${n === 1 ? "ad ends" : "ads end"} in the next ${ENDING_SOON_DAYS} days`,
        href: endingSoon.length === 1 ? `/ads/${endingSoon[0]!.id}` : "/ads?state=live",
        action: "View",
        icon: "ads",
        tone: "blue",
      },
    ] satisfies Task[]
  ).filter((t) => t.count > 0);

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title={greeting(admin.name || admin.email)}
        description={`Last ${days} days, ${formatLocalDay(range.from)} to ${formatLocalDay(range.to)}, in Lagos time.`}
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
        <StatGrid label="Key numbers">
          <StatCard
            label="Waiting for review"
            value={formatCount(waiting)}
            icon="alert"
            tone="amber"
            hint={waiting ? "See the list below" : "All caught up"}
          />
          <StatCard
            label="New providers"
            value={formatCount(totals.newProviders)}
            icon="providers"
            tone="blue"
            trend={daily.map((d) => d.newProviders)}
            href="/providers"
            hint="All providers →"
          />
          <StatCard
            label="Live events"
            value={formatCount(liveEvents.length)}
            icon="events"
            tone="green"
            href="/events?status=approved"
            hint="On bloom.ng/events →"
          />
          <StatCard
            label="Ad views"
            value={formatCount(adTotals.impressions)}
            icon="ads"
            tone="red"
            trend={adTrend}
            href="/ads"
            hint={`${formatCount(adTotals.clicks)} clicks · ${clickRate(adTotals)} click rate`}
          />
        </StatGrid>

        <Card aria-labelledby="attention">
          <CardHeader id="attention" eyebrow="To do" title="Needs your attention" />
          {tasks.length === 0 ? (
            <p className={s.allClear}>
              <span className={s.allClearIcon}>
                <NavIcon name="check" size={18} />
              </span>
              All caught up. Nothing is waiting for you.
            </p>
          ) : (
            <ul className={s.tasks}>
              {tasks.map((t) => (
                <li key={t.key}>
                  <Link href={t.href} className={s.task}>
                    <span className={`${s.taskIcon} ${s[t.tone]}`}>
                      <NavIcon name={t.icon} size={18} />
                    </span>
                    <span className={s.taskLabel}>{t.label(t.count)}</span>
                    <span className={s.taskAction}>
                      {t.action}
                      <NavIcon name="arrow" size={16} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className={s.pair}>
          <Card aria-labelledby="providers-status">
            <CardHeader id="providers-status" eyebrow="Providers" title="By status" />
            <DescriptionList
              items={REVIEW_STATUSES.map((st) => ({
                term: STATUS_LABELS[st],
                detail: <span className={s.big}>{formatCount(stats.providersByStatus[st])}</span>,
              }))}
            />
          </Card>
          <Card aria-labelledby="listings-status">
            <CardHeader id="listings-status" eyebrow="Listings" title="By status" />
            <DescriptionList
              items={LISTING_STATUSES.map((st) => ({
                term: STATUS_LABELS[st],
                detail: <span className={s.big}>{formatCount(stats.listingsByStatus[st])}</span>,
              }))}
            />
          </Card>
        </div>

        <Card aria-labelledby="signups">
          <CardHeader id="signups" eyebrow="Growth" title="New sign-ups per day" />
          <div className={s.pair}>
            <TrendChart
              title="New providers"
              valueName="providers"
              tone="blue"
              data={series(daily, (d) => d.newProviders)}
            />
            <TrendChart
              title="New listings"
              valueName="listings"
              tone="purple"
              data={series(daily, (d) => d.newListings)}
            />
          </div>
        </Card>

        <Card aria-labelledby="engagement">
          <CardHeader id="engagement" eyebrow="Engagement" title="Views and enquiries" />
          {hasEvents ? (
            <div className={s.stack}>
              <StatGrid>
                {ENGAGEMENT.map(({ event, label }) => (
                  <StatCard key={event} value={formatCount(totals.events[event])} label={label} />
                ))}
                <StatCard value={formatCount(totals.uniqueVisitors)} label="Unique visitors" />
              </StatGrid>
              <div className={s.pair}>
                <TrendChart
                  title="Listing views"
                  tone="green"
                  valueName="views"
                  data={series(daily, (d) => d.events.listing_view)}
                />
                <TrendChart
                  title="Enquiries"
                  tone="amber"
                  valueName="enquiries"
                  data={series(daily, (d) => d.events.contact_click)}
                />
              </div>
            </div>
          ) : (
            <Notice>
              No views or enquiries recorded in this range. They are tracked on the public site, and will show here once
              the back office reads the same event store.
            </Notice>
          )}
        </Card>
      </PageBody>
    </>
  );
}
