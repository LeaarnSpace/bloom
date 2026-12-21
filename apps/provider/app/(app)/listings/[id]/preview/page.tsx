import {
  ActivityCard,
  Alert,
  ButtonLink,
  ButtonRow,
  Card,
  Checklist,
  ChecklistRow,
  FormSectionLabel,
  Section,
  SideCard,
  SubmitButton,
} from "@bloom/app-ui";
import { canPublish } from "@bloom/core";
import type { Metadata } from "next";
import phone from "@/app/_components/phoneIntro.module.css";
import { StepIntro } from "@/app/_components/StepIntro";
import { submitListing } from "@/app/actions/listings";
import { cardProps, readyChecks } from "@/lib/listing-view";
import { requireListing } from "@/lib/session";
import { ListingStepper } from "../../_components/ListingStepper";
import s from "../../_components/listings.module.css";

export const metadata: Metadata = { title: "Preview listing" };

// Step 5, Figma 439:10189: the card as parents see it, plus the ready check.
// "Publish listing" sends it to review; admins approve before it goes live.
export default async function ListingPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, listing } = await requireListing(id);
  const checks = readyChecks(listing);
  const ready = checks.every((c) => c.state === "complete");
  const canSubmit = listing.status === "draft" || listing.status === "rejected";
  const editing = listing.status !== "draft";

  return (
    <>
      <ListingStepper current={4} id={id} listing={listing} />
      <Section tone="subtle" spacing="page" className={phone.phoneIntro}>
        <div className={s.previewColumns}>
          <div className={s.previewLeft}>
            <StepIntro
              eyebrow={`${editing ? "EDIT LISTING" : "ADD LISTING"}  ·  STEP 5 OF 5`}
              title="Preview your listing"
              lead="Review this as a parent would. Check the title, tags, schedule, location and price before publishing."
            />
            <div className={s.previewCard}>
              <ActivityCard {...cardProps(listing)} />
            </div>
          </div>
          <div className={s.previewRight}>
            <Card variant="form">
              <FormSectionLabel>READY TO PUBLISH?</FormSectionLabel>
              {listing.status === "rejected" && listing.reviewNote && (
                <Alert title="This listing was not approved">{listing.reviewNote}</Alert>
              )}
              {listing.status === "pending" && (
                <Alert tone="info">This listing is in review. We will let you know when it is live.</Alert>
              )}
              <Checklist>
                {checks.map((c) => (
                  <ChecklistRow
                    key={c.step}
                    icon={c.icon}
                    state={c.state}
                    title={c.title}
                    status={c.status}
                    href={`/listings/${id}/${c.step}`}
                  />
                ))}
              </Checklist>
              <ButtonRow stack>
                {canSubmit ? (
                  <form action={submitListing.bind(null, id)} className={s.fill}>
                    <SubmitButton disabled={!ready || !canPublish(user)}>
                      {listing.status === "rejected" ? "Resubmit listing" : "Publish listing"}
                    </SubmitButton>
                  </form>
                ) : (
                  <ButtonLink href="/listings">Go to my listings</ButtonLink>
                )}
                <ButtonLink href={`/listings/${id}/basics`} variant="secondary">
                  Edit details
                </ButtonLink>
                {listing.status === "draft" && (
                  <ButtonLink href={`/listings/${id}/saved`} variant="secondary">
                    Save as draft
                  </ButtonLink>
                )}
              </ButtonRow>
            </Card>
            <SideCard
              title="WHEN YOU PUBLISH"
              items={[
                "The listing becomes discoverable in search",
                "Your profile badge appears on the listing",
                "Parents can chat, request a trial or WhatsApp you",
              ]}
            />
          </div>
        </div>
      </Section>
    </>
  );
}
