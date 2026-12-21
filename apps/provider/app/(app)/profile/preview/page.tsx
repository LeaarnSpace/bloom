import {
  Alert,
  Avatar,
  ButtonLink,
  ButtonRow,
  Card,
  Checklist,
  ChecklistRow,
  FormSectionLabel,
  Pill,
  Section,
  SideCard,
  SplitLayout,
  SubmitButton,
} from "@bloom/app-ui";
import { canPublish } from "@bloom/core";
import type { Metadata } from "next";
import phone from "@/app/_components/phoneIntro.module.css";
import { OnboardingStepper } from "@/app/_components/OnboardingStepper";
import { publishProfile } from "@/app/actions/profile";
import { experienceLine, profileChecklist, trustBadge } from "@/lib/provider-view";
import { requireProvider } from "@/lib/session";
import { publicProfileUrl } from "@/lib/site";
import { StepIntro } from "@/app/_components/StepIntro";
import f from "@/app/_components/formParts.module.css";
import s from "../_components/profile.module.css";

export const metadata: Metadata = { title: "Preview your profile" };

// Figma 439:9345 "Preview and verification status". After publishing it is
// the provider's profile page (the account menu's "Profile"): same content,
// without the onboarding stepper and publish button.
export default async function ProfilePreviewPage() {
  const { user, provider } = await requireProvider();
  const badge = trustBadge(provider);
  const published = !!provider.publishedAt;
  const checks = profileChecklist(provider);
  const place = [provider.area, provider.city].filter(Boolean).join(", ");

  return (
    <>
      {!published && <OnboardingStepper current={3} linked />}
      <Section tone="subtle" spacing="page" className={phone.phoneIntro}>
        <SplitLayout
          sideOffset={214}
          main={
            <>
              <StepIntro
                eyebrow={published ? "YOUR PROFILE" : "STEP 4 OF 4"}
                saved
                title={
                  <>
                    {published ? "Your public" : "Preview your"} <br />
                    profile
                  </>
                }
                lead={
                  published
                    ? "This is what parents see. Edit anything at any time; changes show straight away."
                    : "This is what parents see. Fix anything missing, then publish — or edit first."
                }
              />
              <Card variant="form" className={s.form}>
                <div className={s.preview}>
                  <div className={s.previewHeadLarge}>
                    <Avatar name={provider.name} size={80} />
                    <div className={s.previewNameLarge}>
                      <h2 className={s.previewTitleLarge}>{provider.name}</h2>
                      <div className={s.previewMetaRow}>
                        <Pill tone={badge.tone}>{badge.label}</Pill>
                        {place && <span>⌖&nbsp;&nbsp;{place}</span>}
                      </div>
                    </div>
                  </div>
                  {provider.description && <p className={s.previewAbout}>{provider.description}</p>}
                  <hr className={f.divider} />
                  <p className={s.previewFoot}>
                    {experienceLine(provider) || "Add your experience and contact details to show them here."}
                  </p>
                </div>
                {provider.status === "rejected" && provider.reviewNote && (
                  <Alert title="Verification was not approved">{provider.reviewNote}</Alert>
                )}
                <div className={s.checklistBlock}>
                  <FormSectionLabel>{published ? "PROFILE CHECKLIST" : "PUBLISH CHECKLIST"}</FormSectionLabel>
                  <Checklist>
                    {checks.map((c) => (
                      <ChecklistRow
                        key={c.key}
                        icon={c.icon}
                        state={c.state}
                        title={c.title}
                        status={c.status}
                        href={c.href}
                      />
                    ))}
                  </Checklist>
                </div>
                {published ? (
                  <ButtonRow stack>
                    <ButtonLink href="/dashboard">Back to dashboard</ButtonLink>
                    <ButtonLink
                      href={publicProfileUrl(provider.slug)}
                      variant="secondary"
                      target="_blank"
                      rel="noreferrer"
                    >
                      View public profile
                    </ButtonLink>
                  </ButtonRow>
                ) : (
                  <form action={publishProfile}>
                    <ButtonRow stack>
                      <SubmitButton disabled={!canPublish(user)}>Publish provider profile</SubmitButton>
                      <ButtonLink href="/profile/details?edit=1" variant="secondary">
                        Edit missing or incorrect details
                      </ButtonLink>
                    </ButtonRow>
                  </form>
                )}
              </Card>
            </>
          }
          side={
            <SideCard
              title={published ? "ABOUT YOUR PROFILE" : "WHAT HAPPENS WHEN YOU PUBLISH"}
              items={[
                "Your profile becomes discoverable to parents",
                "You appear as Listed until verification finishes",
                "Your badge updates automatically when checks pass",
                "You can edit your profile at any time",
              ]}
            />
          }
        />
      </Section>
    </>
  );
}
