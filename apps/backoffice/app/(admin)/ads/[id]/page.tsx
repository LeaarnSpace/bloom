import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  formatCount,
  adState,
  clickRate,
  eachLocalDate,
  type AdDay,
  type LocalDate,
  firstParam,
  platformToday,
} from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { adImageSrc, adSlotLabel } from "@/lib/ad-labels";
import { formatDateTime, formatLocalDay } from "@/lib/format";
import { adServices, services } from "@/services";
import {
  Button,
  ButtonLink,
  Card,
  CardHeader,
  ConfirmDialog,
  DescriptionList,
  Notice,
  PageBody,
  PageHeader,
  SplitLayout,
  StatCard,
  StatGrid,
  TrendChart,
} from "@/ui";
import { ReviewPanel } from "../../_components/ReviewPanel";
import { deleteAd, reviewAd, setAdPaused } from "../actions";
import s from "../ads.module.css";
import { AdStateBadge } from "../AdStateBadge";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// Read once per request: the title and the page share it.
const getAd = cache((id: string) => adServices().ads.getById(id));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireAdmin();
  const ad = await getAd((await params).id);
  return { title: `${ad?.name ?? "Ad"} · Bloom back office` };
}

const DECIDED: Record<string, string> = {
  approved: "Ad approved. It shows on the site between its first and last day.",
  rejected: "Ad rejected. It won’t show.",
  paused: "Ad paused. It’s off the site until you resume it.",
  resumed: "Ad resumed.",
};

const SAVED: Record<string, string> = {
  "1": "Ad saved.",
  review: "Ad saved. The picture or link changed, so it’s off the site until someone approves it again.",
};

// One entry per day the ad has run so far, including days with nothing.
function series(days: AdDay[], from: LocalDate, to: LocalDate, pick: (d: AdDay) => number) {
  if (to < from) return [];
  const byDate = new Map(days.map((d) => [d.date, d]));
  return eachLocalDate({ from, to }).map((date) => {
    const day = byDate.get(date);
    return { key: date, label: formatLocalDay(date), value: day ? pick(day) : 0 };
  });
}

export default async function AdPage({ params, searchParams }: Props) {
  await requireAdmin();
  const { id } = await params;
  const query = await searchParams;
  const decided = firstParam(query.decided);
  const saved = firstParam(query.saved);
  const stale = firstParam(query.stale) === "1";

  const { adStats } = adServices();
  const [ad, days, history] = await Promise.all([getAd(id), adStats.daily(id), services.reviewLog.history("ad", id)]);
  if (!ad) notFound();
  const today = platformToday();
  const state = adState(ad, today);
  const totals = days.reduce((t, d) => ({ impressions: t.impressions + d.impressions, clicks: t.clicks + d.clicks }), {
    impressions: 0,
    clicks: 0,
  });
  const last = ad.endsOn < today ? ad.endsOn : today;

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/ads">Ads</Link> <span aria-hidden="true">·</span> <AdStateBadge ad={ad} today={today} />
          </>
        }
        title={ad.name}
        description={
          <>
            {ad.advertiser} · {formatLocalDay(ad.startsOn)} – {formatLocalDay(ad.endsOn)} · added{" "}
            {formatDateTime(ad.createdAt)}
          </>
        }
        actions={
          <>
            <ButtonLink href={`/ads/${ad.id}/edit`} variant="secondary">
              Edit ad
            </ButtonLink>
            {(ad.status === "approved" || ad.status === "paused") && (
              <form action={setAdPaused.bind(null, ad.id, ad.status === "approved")}>
                <Button type="submit" variant="secondary">
                  {ad.status === "approved" ? "Pause" : "Resume"}
                </Button>
              </form>
            )}
            <ConfirmDialog
              triggerLabel="Delete"
              title={`Delete “${ad.name}”?`}
              confirmLabel="Delete ad"
              action={deleteAd.bind(null, ad.id)}
            >
              The ad, its picture and its view and click counts are deleted. This can’t be undone. To stop it showing
              but keep the record, pause it instead.
            </ConfirmDialog>
          </>
        }
      />
      <PageBody>
        {saved && SAVED[saved] && <Notice tone="success">{SAVED[saved]}</Notice>}
        {decided && DECIDED[decided] && <Notice tone="success">{DECIDED[decided]}</Notice>}
        {stale && (
          <Notice tone="error">
            Nothing changed: this ad’s status changed since the page was opened. Check it below.
          </Notice>
        )}
        <SplitLayout
          main={
            <>
              <Card aria-labelledby="creative">
                <CardHeader id="creative" eyebrow={adSlotLabel(ad.slot)} title="What parents see" />
                <figure className={s.preview}>
                  <figcaption className={s.previewLabel}>Sponsored ad</figcaption>
                  {/* Admin-only route, so not next/image. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={adImageSrc(ad)} alt={ad.altText} className={s.creative} />
                </figure>
                <DescriptionList
                  items={[
                    { term: "Read out as", detail: ad.altText },
                    {
                      term: "Click goes to",
                      detail: (
                        <a href={ad.linkUrl} target="_blank" rel="noreferrer">
                          {ad.linkUrl}
                        </a>
                      ),
                    },
                  ]}
                />
              </Card>
              <Card aria-labelledby="results">
                <CardHeader id="results" eyebrow="Results" title="Views and clicks" />
                <div className={s.results}>
                  <StatGrid label="Totals">
                    <StatCard value={formatCount(totals.impressions)} label="Views" hint="Seen on screen" />
                    <StatCard value={formatCount(totals.clicks)} label="Clicks" />
                    <StatCard value={clickRate(totals)} label="Click rate" hint="Clicks per 100 views" />
                  </StatGrid>
                  {state === "pending" || ad.startsOn > today ? (
                    <p className={s.muted}>Counts start on the first day it shows.</p>
                  ) : (
                    <>
                      <TrendChart
                        title="Views by day"
                        kind="area"
                        tone="blue"
                        valueName="views"
                        data={series(days, ad.startsOn, last, (d) => d.impressions)}
                      />
                      <TrendChart
                        title="Clicks by day"
                        kind="area"
                        tone="red"
                        valueName="clicks"
                        data={series(days, ad.startsOn, last, (d) => d.clicks)}
                      />
                    </>
                  )}
                </div>
              </Card>
              <Card aria-labelledby="record">
                <CardHeader id="record" eyebrow="Record" title="Details" />
                <DescriptionList
                  items={[
                    { term: "Advertiser", detail: ad.advertiser },
                    { term: "Contact", detail: ad.contactEmail ?? "Not given" },
                    { term: "Shows on", detail: adSlotLabel(ad.slot) },
                    { term: "Runs", detail: `${formatLocalDay(ad.startsOn)} – ${formatLocalDay(ad.endsOn)} (Lagos)` },
                    { term: "Notes", detail: ad.notes ?? "None" },
                    { term: "Last updated", detail: formatDateTime(ad.updatedAt) },
                  ]}
                />
              </Card>
            </>
          }
          side={
            <ReviewPanel
              status={ad.status}
              note={ad.reviewNote}
              history={history}
              action={reviewAd.bind(null, ad.id)}
              subjectLabel="the team"
              noteHint="Required when rejecting. For the team; advertisers don’t see it."
            />
          }
        />
      </PageBody>
    </>
  );
}
