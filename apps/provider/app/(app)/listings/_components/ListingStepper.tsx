import { isListingStepComplete, LISTING_STEP_LABELS, LISTING_STEPS, type ListingInput } from "@bloom/core";
import { Section, Stepper } from "@bloom/app-ui";

// Figma "Section — Progress" on the add-listing frames (439:9799); on phones
// the "Step 2 of 5 • Audience and format" summary (mobile 3297:54430).
const LABELS = [...LISTING_STEPS.map((step) => LISTING_STEP_LABELS[step]), "Preview listing"];
const PATHS = [...LISTING_STEPS, "preview"];

// Steps link back once the listing exists; ticks show finished steps, so
// jumping back to edit one keeps the others ticked.
export function ListingStepper({ current, id, listing }: { current: number; id?: string; listing?: ListingInput }) {
  const done = listing
    ? LISTING_STEPS.map((step, i) => (isListingStepComplete(listing, step) ? i : -1)).filter((i) => i >= 0)
    : [];
  return (
    <Section spacing="tight" bordered>
      <Stepper
        label="Add listing"
        current={current}
        done={done}
        steps={LABELS.map((label, i) => ({ label, href: id ? `/listings/${id}/${PATHS[i]}` : undefined }))}
        compact
      />
    </Section>
  );
}
