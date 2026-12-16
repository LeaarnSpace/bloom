import type { Metadata } from "next";
import { ActivitiesPage } from "@/activities/designs/ActivitiesPage";
import { ACTIVITIES_COPY, pageTitle } from "@/activities/lib/copy";
import type { EventsDesign } from "@/events/lib/design";
import { sharePreview } from "@/lib/share-preview";

// Built once per design and kept, like What's on (../events/page.tsx).
export const revalidate = 3600;

export const metadata: Metadata = {
  title: pageTitle(),
  description: ACTIVITIES_COPY.lead,
  ...sharePreview({ url: "/share/home.jpg", alt: "Bloom: Find what helps your child bloom" }),
};

export default async function Page({ params }: { params: Promise<{ design: EventsDesign }> }) {
  return <ActivitiesPage design={(await params).design} />;
}
