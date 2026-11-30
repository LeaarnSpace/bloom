import type { Metadata } from "next";
import Link from "next/link";
import { localDate, PLATFORM_TIME_ZONE } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { PageBody, PageHeader } from "@/ui";
import { saveAd } from "../actions";
import { AdForm } from "../AdForm";

export const metadata: Metadata = { title: "Add ad · Bloom back office" };

export default async function NewAdPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader
        eyebrow={<Link href="/ads">Ads</Link>}
        title="Add ad"
        description="It shows on the site once someone approves it, between its first and last day."
      />
      <PageBody>
        <AdForm action={saveAd.bind(null, null)} cancelHref="/ads" today={localDate(new Date(), PLATFORM_TIME_ZONE)} />
      </PageBody>
    </>
  );
}
