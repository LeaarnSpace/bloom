import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CleanDetail } from "@/events/designs/clean/Detail";
import { WarmDetail } from "@/events/designs/warm/Detail";
import type { EventsDesign } from "@/events/lib/design";
import { loadEventPage } from "@/events/lib/event";

type Props = { params: Promise<{ design: EventsDesign; slug: string }> };

// Each event page is built on its first visit and kept, like the listing
// (see ../page.tsx). ?date= is read in the browser.
export const revalidate = 3600;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await loadEventPage((await params).slug);
  return page ? { title: page.event.title, description: page.event.summary } : {};
}

export default async function EventPage({ params }: Props) {
  const { design, slug } = await params;
  const page = await loadEventPage(slug);
  if (!page) notFound();
  return design === "warm" ? <WarmDetail page={page} /> : <CleanDetail page={page} />;
}
