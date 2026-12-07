import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { locations } from "@/services";
import { PageBody, PageHeader } from "@/ui";
import { saveEvent } from "../actions";
import { EventForm } from "../EventForm";

export const metadata: Metadata = { title: "Add event · Bloom back office" };

export default async function NewEventPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader
        eyebrow={<Link href="/events">Events</Link>}
        title="Add event"
        description="It waits in the queue like any other event, unless you approve it now."
      />
      <PageBody>
        <EventForm action={saveEvent.bind(null, null)} locations={await locations().all()} cancelHref="/events" />
      </PageBody>
    </>
  );
}
