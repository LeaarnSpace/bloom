import { ActivitiesPage } from "@/activities/designs/ActivitiesPage";
import { categoryMetadata } from "@/activities/lib/category-metadata";
import type { EventsDesign } from "@/events/lib/design";

// Built once per design and kept, like What's on (../events/page.tsx).
export const revalidate = 3600;

export const generateMetadata = () => categoryMetadata();

export default async function Page({ params }: { params: Promise<{ design: EventsDesign }> }) {
  return <ActivitiesPage design={(await params).design} />;
}
