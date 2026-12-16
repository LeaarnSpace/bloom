import { notFound } from "next/navigation";
import { categoryBySlug } from "@bloom/core";
import { ActivitiesPage } from "@/activities/designs/ActivitiesPage";
import { categoryMetadata } from "@/activities/lib/category-metadata";
import type { EventsDesign } from "@/events/lib/design";

// One static copy per category, made on its first visit.
export const revalidate = 3600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ design: EventsDesign; category: string }> };

export const generateMetadata = async ({ params }: Props) =>
  categoryMetadata(categoryBySlug((await params).category)?.slug);

export default async function Page({ params }: Props) {
  const { design, category } = await params;
  const found = categoryBySlug(category);
  if (!found) notFound();
  return <ActivitiesPage design={design} category={found.slug} />;
}
