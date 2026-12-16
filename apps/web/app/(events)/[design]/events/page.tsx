import type { EventsDesign } from "@/events/lib/design";
import { lagosToday } from "@/events/lib/listing";
import { WhatsOn } from "@/events/designs/WhatsOn";
import { sharePreview } from "@/lib/share-preview";

export const metadata = sharePreview({ url: "/share/events.jpg", alt: "Bloom: Fun events for kids" });

// Built once per design and kept (served as a static file): an event or ad
// change refreshes it straight away (app/api/revalidate), and it is rebuilt
// at least hourly so "today" moves on. The server draws the first view only;
// other views and searches are worked out in the browser.
export const revalidate = 3600;

export default async function WhatsOnPage({ params }: { params: Promise<{ design: EventsDesign }> }) {
  return <WhatsOn design={(await params).design} today={lagosToday()} />;
}
