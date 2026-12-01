import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CleanDetail } from "@/events/designs/clean/Detail";
import { WarmDetail } from "@/events/designs/warm/Detail";
import { activeDesign } from "@/events/lib/design";
import { loadEventPage } from "@/events/lib/event";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ date?: string | string[] }> };

const requestedDate = (date: string | string[] | undefined) => (Array.isArray(date) ? date[0] : date);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, { date }] = await Promise.all([params, searchParams]);
  const page = await loadEventPage(slug, requestedDate(date));
  return page ? { title: page.event.title, description: page.event.summary } : {};
}

export default async function EventPage({ params, searchParams }: Props) {
  const [{ slug }, { date }] = await Promise.all([params, searchParams]);
  const [design, page] = await Promise.all([activeDesign(), loadEventPage(slug, requestedDate(date))]);
  if (!page) notFound();
  return design === "warm" ? <WarmDetail page={page} /> : <CleanDetail page={page} />;
}
