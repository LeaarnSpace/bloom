import { ButtonLink, ButtonRow, FormSectionLabel, Lead, PageTitle, PromoBanner, Section } from "@bloom/app-ui";
import type { Metadata } from "next";
import phone from "@/app/_components/phoneIntro.module.css";
import { redirect } from "next/navigation";
import { getEntitlement } from "@/lib/plan";
import { locationLine, sideBadgeLabel } from "@/lib/provider-view";
import { requireProvider } from "@/lib/session";
import { publicProfileUrl } from "@/lib/site";
import { ProfilePreviewCard } from "../_components/ProfilePreviewCard";
import s from "../_components/profile.module.css";
import page from "./live.module.css";

export const metadata: Metadata = { title: "Your profile is live" };

const NEXT_STEPS = [
  ["Add your first listing", "Dates, age bands, price and what is included."],
  ["Watch for enquiries", "You will be notified when a parent writes."],
  ["Finish verification", "We will update your badge once CAC checks pass."],
];

// Figma 439:9444 "Profile published".
export default async function ProfileLivePage() {
  const { provider } = await requireProvider();
  if (!provider.publishedAt) redirect("/profile/preview");
  const entitlement = await getEntitlement(provider);
  const steps = provider.status === "approved" ? NEXT_STEPS.slice(0, 2) : NEXT_STEPS;

  return (
    <Section tone="subtle" spacing="page" className={`${page.section} ${phone.phoneIntro}`}>
      <div className={page.stack}>
        <PageTitle size="hero">Your profile is live</PageTitle>
        <Lead>
          Parents can now find {provider.name} on Bloom. Add your first listing so they can see what you offer.
        </Lead>
        <div className={`${s.liveColumns} ${page.columns}`}>
          <div className={s.nextSteps}>
            <FormSectionLabel>NEXT STEPS</FormSectionLabel>
            <ol className={page.list}>
              {steps.map(([title, body], i) => (
                <li key={title} className={s.nextStep}>
                  <span className={s.nextNum} aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className={s.nextText}>
                    <span className={s.nextTitle}>{title}</span>
                    <span className={s.nextBody}>{body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <ProfilePreviewCard
            name={provider.name}
            badge={sideBadgeLabel(provider, "preview")}
            description={provider.description}
            location={locationLine(provider)}
          />
        </div>
        <ButtonRow stack>
          <ButtonLink href="/listings/new">Add your first listing</ButtonLink>
          <ButtonLink href={publicProfileUrl(provider.slug)} variant="secondary" target="_blank" rel="noreferrer">
            View public profile
          </ButtonLink>
        </ButtonRow>
        {entitlement.plan === "free" && (
          <div className={page.promo}>
            <PromoBanner
              title="Free gets you found. Pro helps you grow."
              action={
                <ButtonLink href="/plans" variant="secondary">
                  See what Pro adds
                </ButtonLink>
              }
            >
              See who is interested, reply from one inbox and see how your fee compares with similar providers.
            </PromoBanner>
          </div>
        )}
      </div>
    </Section>
  );
}
