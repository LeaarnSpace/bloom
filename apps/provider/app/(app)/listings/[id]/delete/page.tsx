import { ButtonLink, ButtonRow, Card, Lead, PageTitle, Section } from "@bloom/app-ui";
import type { Metadata } from "next";
import { SubmitButton } from "@/app/_components/SubmitButton";
import { deleteListing } from "@/app/actions/listings";
import { requireListing } from "@/lib/session";
import s from "../../_components/result.module.css";

export const metadata: Metadata = { title: "Delete listing" };

// Not drawn in Figma: a plain confirmation in the result-page style.
export default async function DeleteListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { listing } = await requireListing(id);
  return (
    <Section tone="subtle" spacing="auth" className={s.result}>
      <div className={s.stack}>
        <PageTitle size="section">Delete “{listing.title}”?</PageTitle>
        <Lead>
          {listing.status === "approved"
            ? "Parents will no longer find it in search. Enquiries you already have stay in your inbox. This can’t be undone."
            : "The listing and its details will be removed. This can’t be undone."}
        </Lead>
        <Card as="form" action={deleteListing.bind(null, id)} variant="side" className={s.confirm}>
          <ButtonRow>
            <SubmitButton variant="danger">Delete listing</SubmitButton>
            <ButtonLink href="/listings" variant="secondary">
              Keep listing
            </ButtonLink>
          </ButtonRow>
        </Card>
      </div>
    </Section>
  );
}
