import type { Metadata } from "next";
import Link from "next/link";
import {
  AD_STATES,
  adState,
  clickRate,
  localDate,
  PLATFORM_TIME_ZONE,
  type Ad,
  type AdState,
  firstParam,
} from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { AD_STATE_LOOK, adImageSrc, adSlotLabel, parseAdState } from "@/lib/ad-labels";
import { matchesQuery } from "@/lib/data";
import { formatCount, formatLocalDay } from "@/lib/format";
import { adServices } from "@/services";
import {
  ButtonLink,
  DataTable,
  EmptyState,
  FilterTabs,
  Notice,
  PageBody,
  PageHeader,
  SearchForm,
  type Column,
} from "@/ui";
import s from "../lists.module.css";
import a from "./ads.module.css";
import { AdStateBadge } from "./AdStateBadge";

export const metadata: Metadata = { title: "Ads · Bloom back office" };

type Params = Record<string, string | string[] | undefined>;
type Row = Ad & { state: AdState; impressions: number; clicks: number };

// ?state= live | pending | scheduled | paused | ended | rejected | all (default); ?q= search.
export default async function AdsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const rawState = firstParam(params.state);
  const state = parseAdState(rawState) ?? "all";
  const q = firstParam(params.q)?.trim() || undefined;
  const deleted = firstParam(params.deleted);

  const { ads, adStats } = adServices();
  const today = localDate(new Date(), PLATFORM_TIME_ZONE);
  // Two queries in all: the ads, and every ad's totals.
  const [all, totals] = await Promise.all([ads.list(), adStats.totals()]);
  const rows: Row[] = all
    .filter((ad) => matchesQuery(q, [ad.name, ad.advertiser, ad.linkUrl]))
    .map((ad) => ({ ...ad, state: adState(ad, today), impressions: 0, clicks: 0, ...totals[ad.id] }));
  const counts = Object.fromEntries(AD_STATES.map((st) => [st, rows.filter((r) => r.state === st).length]));
  const shown = state === "all" ? rows : rows.filter((r) => r.state === state);

  const href = (st: string) => `/ads?${new URLSearchParams({ state: st, ...(q ? { q } : {}) })}`;
  const columns: Column<Row>[] = [
    {
      header: "Ad",
      cell: (ad) => (
        <span className={a.adCell}>
          {/* Admin-only route, so not next/image. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={adImageSrc(ad)} alt="" className={a.thumb} loading="lazy" />
          <span className={s.primary}>
            <Link href={`/ads/${ad.id}`}>{ad.name}</Link>
            <span className={s.muted}>{ad.advertiser}</span>
          </span>
        </span>
      ),
    },
    {
      header: "Runs",
      cell: (ad) => (
        <span className={s.primary}>
          {formatLocalDay(ad.startsOn)} – {formatLocalDay(ad.endsOn)}
          <span className={s.muted}>{adSlotLabel(ad.slot)}</span>
        </span>
      ),
    },
    { header: "Status", cell: (ad) => <AdStateBadge ad={ad} today={today} /> },
    { header: "Views", cell: (ad) => formatCount(ad.impressions), align: "end" },
    { header: "Clicks", cell: (ad) => formatCount(ad.clicks), align: "end" },
    { header: "Click rate", cell: (ad) => clickRate(ad), align: "end" },
    {
      header: "Actions",
      cell: (ad) => (
        <span className={s.links}>
          <Link href={`/ads/${ad.id}`}>{ad.status === "pending" ? "Review" : "View"}</Link>
          <Link href={`/ads/${ad.id}/edit`}>Edit</Link>
        </span>
      ),
    },
  ];

  const tabs: (AdState | "all")[] = ["all", ...AD_STATES];
  return (
    <>
      <PageHeader
        eyebrow="Sponsored"
        title="Ads"
        description="Pictures advertisers pay for. An ad shows only once approved, between its first and last day, and always under a “Sponsored ad” label."
        actions={<ButtonLink href="/ads/new">+ Add ad</ButtonLink>}
      >
        <FilterTabs
          label="Filter by status"
          tabs={tabs.map((st) => ({
            href: href(st),
            label: st === "all" ? "All" : AD_STATE_LOOK[st].tab,
            count: st === "all" ? rows.length : (counts[st] ?? 0),
            current: st === state,
          }))}
        />
      </PageHeader>
      <PageBody>
        {deleted && <Notice tone="success">Deleted “{deleted}”.</Notice>}
        <SearchForm
          label="Search ads"
          placeholder="Name, advertiser or link"
          defaultValue={q}
          keep={state === "all" ? {} : { state }}
        />
        {shown.length === 0 ? (
          <EmptyState title={q ? "No ads match your search" : "No ads here"}>
            {q ? "Try another word." : "Add one with “+ Add ad”."}
          </EmptyState>
        ) : (
          <DataTable
            caption={`${state === "all" ? "All" : AD_STATE_LOOK[state].tab} ads${q ? ` matching “${q}”` : ""}, ${shown.length} shown`}
            columns={columns}
            rows={shown}
            rowKey={(ad) => ad.id}
            rowHref={(ad) => `/ads/${ad.id}`}
          />
        )}
      </PageBody>
    </>
  );
}
