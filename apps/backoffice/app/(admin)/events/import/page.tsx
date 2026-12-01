import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { PageBody, PageHeader } from "@/ui";
import { ImportForm } from "./ImportForm";

export const metadata: Metadata = { title: "Import events · Bloom back office" };

export default async function ImportEventsPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader
        eyebrow={<Link href="/events">Events</Link>}
        title="Import events"
        description="Upload a spreadsheet of events. Each good row is added as pending, to review like any other event."
      />
      <PageBody>
        <ImportForm />
      </PageBody>
    </>
  );
}
