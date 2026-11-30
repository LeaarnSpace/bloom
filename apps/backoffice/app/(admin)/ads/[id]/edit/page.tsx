import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { localDate, PLATFORM_TIME_ZONE } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { adImageSrc } from "@/lib/ad-labels";
import { adServices } from "@/services";
import { PageBody, PageHeader } from "@/ui";
import { saveAd } from "../../actions";
import { AdForm } from "../../AdForm";
import { AdStateBadge } from "../../AdStateBadge";

export const metadata: Metadata = { title: "Edit ad · Bloom back office" };

export default async function EditAdPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const ad = await adServices().ads.getById((await params).id);
  if (!ad) notFound();
  const today = localDate(new Date(), PLATFORM_TIME_ZONE);
  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/ads">Ads</Link> <span aria-hidden="true">·</span> <AdStateBadge ad={ad} today={today} />
          </>
        }
        title={`Edit “${ad.name}”`}
        description="Date and advertiser changes apply straight away. A new picture, description or link on an approved ad sends it back for review."
      />
      <PageBody>
        <AdForm
          action={saveAd.bind(null, ad.id)}
          ad={ad}
          imageSrc={adImageSrc(ad)}
          cancelHref={`/ads/${ad.id}`}
          today={today}
        />
      </PageBody>
    </>
  );
}
