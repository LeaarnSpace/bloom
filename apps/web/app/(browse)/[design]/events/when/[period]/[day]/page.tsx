import { platformToday } from "@bloom/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WhatsOn } from "@/events/designs/WhatsOn";
import { loadCatalogue } from "@/events/lib/catalogue";
import { isNearToday } from "@/site/lib/days";
import type { Design } from "@/site/lib/design";
import { isPeriod, periodCount, periodHeadline, periodImageUrl, periodSearch, periodText } from "@/events/lib/periods";
import { sharePreview } from "@/lib/share-preview";

// What's on today, this week, this weekend or this month, to share: /events/today,
// /events/this-week, /events/this-weekend, /events/this-month. proxy.ts adds the design and the
// Lagos day, so each day has its own static copy and a preview is never
// yesterday's. Made on the first visit and kept like the listing.
export const revalidate = 3600;
export const generateStaticParams = () => [];

type Params = { design: Design; period: string; day: string };

function checked({ period, day }: Params) {
  if (!isPeriod(period) || !isNearToday(day, platformToday())) notFound();
  return { period, day };
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { period, day } = checked(await params);
  const count = periodCount(await loadCatalogue(day), period, day);
  const { title, when, range } = periodText(period, day);
  return {
    title,
    description: "Explore on Bloom",
    ...sharePreview({
      title: periodHeadline(count, when),
      url: periodImageUrl(period, day),
      alt: `${title}, ${range}`,
    }),
  };
}

export default async function PeriodPage({ params }: { params: Promise<Params> }) {
  const all = await params;
  const { period, day } = checked(all);
  return <WhatsOn design={all.design} today={day} search={periodSearch(period)} />;
}
