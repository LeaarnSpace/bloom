import { ButtonLink } from "@bloom/app-ui";
import type { Metadata } from "next";
import { missingListingSteps } from "@bloom/core";
import { requireListing } from "@/lib/session";
import { ResultPage } from "../../_components/ResultPage";

export const metadata: Metadata = { title: "Draft saved" };

// Figma 439:10290.
export default async function DraftSavedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { listing } = await requireListing(id);
  const next = missingListingSteps(listing)[0] ?? "preview";
  return (
    <ResultPage
      title="Draft saved"
      lead="Your listing is saved in My listings and is not visible to parents. Come back any time to finish it."
      actions={
        <>
          <ButtonLink href={`/listings/${id}/${next}`}>Continue editing</ButtonLink>
          <ButtonLink href="/listings" variant="secondary">
            Go to my listings
          </ButtonLink>
        </>
      }
    />
  );
}
