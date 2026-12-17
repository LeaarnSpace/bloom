import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { locations, services } from "@/services";
import { Notice, PageBody, PageHeader } from "@/ui";
import { saveListing } from "../../actions";
import { ListingForm } from "../../ListingForm";

export const metadata: Metadata = { title: "Edit listing · Bloom back office" };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const listing = await services.listings.getById(id);
  if (!listing) notFound();
  const [provider, areas] = await Promise.all([services.providers.getById(listing.providerId), locations().all()]);
  const back = `/listings/${encodeURIComponent(listing.id)}`;

  return (
    <>
      <PageHeader
        eyebrow={<Link href={back}>Listing</Link>}
        title="Edit listing"
        description={`For ${provider?.name ?? "an unknown provider"}.`}
      />
      <PageBody>
        {provider?.deletedAt ? (
          // Saving would put the cover back on the site.
          <Notice>
            {provider.name} is deactivated, so this listing can’t be edited until the provider is reactivated.
          </Notice>
        ) : (
          <>
            <Notice>Saving sends the listing back to the review queue, unless you approve it straight away.</Notice>
            <ListingForm
              action={saveListing.bind(null, listing.id)}
              listing={listing}
              locations={areas}
              cancelHref={back}
            />
          </>
        )}
      </PageBody>
    </>
  );
}
