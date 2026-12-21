import { ActivityCard, FormSectionLabel, Section, SideCard, SplitLayout } from "@bloom/app-ui";
import type { ListingInput, Listing } from "@bloom/core";
import type { ReactNode } from "react";
import phone from "@/app/_components/phoneIntro.module.css";
import { StepIntro } from "@/app/_components/StepIntro";
import { cardProps } from "@/lib/listing-view";
import { ListingStepper } from "./ListingStepper";
import s from "./listings.module.css";

// Shared frame for steps 1–4 (439:9826 and siblings): stepper, intro and
// form on the left; the listing preview card and tips on the right.
export function StepFrame({
  step,
  title,
  lead,
  tips,
  listing,
  draftInput,
  children,
}: {
  step: number;
  title: string;
  lead: ReactNode;
  tips: string[];
  listing: Listing | null;
  // Used for the preview before the first save.
  draftInput: ListingInput;
  children: ReactNode;
}) {
  const editing = listing && listing.status !== "draft";
  return (
    <>
      <ListingStepper current={step} id={listing?.id} listing={listing ?? undefined} />
      <Section tone="subtle" spacing="page" className={phone.phoneIntro}>
        <SplitLayout
          main={
            <>
              <StepIntro
                eyebrow={`${editing ? "EDIT LISTING" : "ADD LISTING"}  ·  STEP ${step + 1} OF 5`}
                editing={editing ? "Changes are checked again before going live" : undefined}
                title={title}
                lead={lead}
              />
              {children}
            </>
          }
          side={
            <div className={s.sideColumn}>
              {/* The preview reflects the last save. */}
              <div className={s.livePreview}>
                <FormSectionLabel>LISTING PREVIEW</FormSectionLabel>
                <ActivityCard {...cardProps(listing ?? draftInput)} headingLevel="h3" />
              </div>
              <SideCard title="TIPS" items={tips} />
            </div>
          }
        />
      </Section>
    </>
  );
}
