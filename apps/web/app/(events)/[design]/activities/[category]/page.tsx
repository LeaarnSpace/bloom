import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categoryBySlug } from "@bloom/core";
import { ActivitiesPage } from "@/activities/designs/ActivitiesPage";
import { ACTIVITIES_COPY, pageTitle } from "@/activities/lib/copy";
import type { EventsDesign } from "@/events/lib/design";
import { sharePreview } from "@/lib/share-preview";

// One static copy per category, made on its first visit.
export const revalidate = 3600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ design: EventsDesign; category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return {
    title: pageTitle((await params).category),
    description: ACTIVITIES_COPY.lead,
    ...sharePreview({ url: "/share/home.jpg", alt: "Bloom: Find what helps your child bloom" }),
  };
}

export default async function Page({ params }: Props) {
  const { design, category } = await params;
  const found = categoryBySlug(category);
  if (!found) notFound();
  return <ActivitiesPage design={design} category={found.slug} />;
}
