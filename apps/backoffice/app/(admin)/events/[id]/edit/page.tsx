import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { eventServices, locations } from "@/services";
import { PageBody, PageHeader, StatusBadge } from "@/ui";
import { saveEvent } from "../../actions";
import { EventForm } from "../../EventForm";

export const metadata: Metadata = { title: "Edit event · Bloom back office" };

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const event = /^\d+$/.test(id) ? await eventServices().events.getById(id) : null;
  if (!event) notFound();
  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/events">Events</Link> <span aria-hidden="true">·</span> <StatusBadge status={event.status} />
          </>
        }
        title={`Edit “${event.title}”`}
        description="Changes go live straight away on an approved event. The page link stays the same."
      />
      <PageBody>
        <EventForm
          action={saveEvent.bind(null, event.id)}
          event={event}
          locations={await locations().all()}
          cancelHref={`/events/${event.id}`}
        />
      </PageBody>
    </>
  );
}
