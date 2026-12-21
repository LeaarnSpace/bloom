import { Section, Stepper } from "@bloom/app-ui";

// Figma "Section — Progress" (439:9122): the four onboarding steps.
const STEPS = ["Create account", "Create profile", "Experience and verification", "Preview and publish"];
const HREFS = [undefined, "/profile/details", "/profile/credentials", "/profile/preview"];

// `linked` makes finished steps link back; `done` lists ticked steps when
// editing (otherwise every earlier step is done).
export function OnboardingStepper({
  current,
  linked = false,
  done,
}: {
  current: number;
  linked?: boolean;
  done?: number[];
}) {
  return (
    <Section spacing="tight" bordered>
      <Stepper
        label="Provider onboarding"
        current={current}
        done={done}
        steps={STEPS.map((label, i) => ({ label, href: linked ? HREFS[i] : undefined }))}
        compact
      />
    </Section>
  );
}
