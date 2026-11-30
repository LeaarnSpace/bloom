import { ButtonLink, buttonClass } from "@bloom/app-ui";
import type { Metadata } from "next";
import { ShareButton } from "@/app/_components/ShareButton";
import { requireListing } from "@/lib/session";
import { publicListingUrl } from "@/lib/site";
import { ResultPage } from "../../_components/ResultPage";

export const metadata: Metadata = { title: "Listing submitted" };

// Figma 439:10275 ("… is live"). Listings are reviewed before parents see
// them, so until approval this reads "is in review"; once approved it
// matches the frame, with View / Add another / Share.
export default async function ListingSubmittedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { listing } = await requireListing(id);
  const live = listing.status === "approved";
  const url = publicListingUrl(id);

  return (
    <ResultPage
      title={
        <>
          {listing.title}
          <br />
          {live ? "is live" : "is in review"}
        </>
      }
      lead={
        live
          ? "Parents can now find it in search and on your profile. You will be notified when someone enquires."
          : "We check every listing before parents see it, usually within one working day. Once it is approved, parents can find it in search and on your profile."
      }
      actions={
        live ? (
          <>
            <ButtonLink href={url} target="_blank" rel="noreferrer">
              View public listing
            </ButtonLink>
            <ButtonLink href="/listings/new" variant="secondary">
              Add another listing
            </ButtonLink>
            <ShareButton url={url} title={listing.title} className={buttonClass({ variant: "secondary" })}>
              Share listing
            </ShareButton>
          </>
        ) : (
          <>
            <ButtonLink href="/listings">Go to my listings</ButtonLink>
            <ButtonLink href="/listings/new" variant="secondary">
              Add another listing
            </ButtonLink>
          </>
        )
      }
    />
  );
}
