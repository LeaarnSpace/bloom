import { firstParam } from "@bloom/core";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { allProviders } from "@/lib/data";
import { locations } from "@/services";
import { ButtonLink, EmptyState, PageBody, PageHeader } from "@/ui";
import { saveListing } from "../actions";
import { ListingForm } from "../ListingForm";

export const metadata: Metadata = { title: "Add listing · Bloom back office" };

// ?provider=<id> preselects the provider (from a provider's page).
export default async function NewListingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const providerId = firstParam((await searchParams).provider);
  // Deactivated providers can't take new listings (saveListing refuses them).
  const [all, areas] = await Promise.all([allProviders(), locations().all()]);
  const providers = all.filter((p) => !p.deletedAt).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/listings">Listings</Link>}
        title="Add listing"
        description="Upload a listing on behalf of a provider. It is saved under their account."
      />
      <PageBody>
        {providers.length === 0 ? (
          <EmptyState
            title="No providers yet"
            action={
              <ButtonLink href="/providers" variant="secondary">
                Go to providers
              </ButtonLink>
            }
          >
            A listing must belong to a provider.
          </EmptyState>
        ) : (
          <ListingForm
            action={saveListing.bind(null, null)}
            providers={providers.map(({ id, name, status }) => ({ id, name, status }))}
            providerId={providers.some((p) => p.id === providerId) ? providerId : undefined}
            locations={areas}
            cancelHref="/listings"
          />
        )}
      </PageBody>
    </>
  );
}
