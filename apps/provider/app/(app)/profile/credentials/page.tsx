import { SideCard, SplitLayout, Section } from "@bloom/app-ui";
import type { Metadata } from "next";
import phone from "@/app/_components/phoneIntro.module.css";
import { OnboardingStepper } from "@/app/_components/OnboardingStepper";
import { saveCredentials } from "@/app/actions/profile";
import { BUSINESS_TYPE_OPTIONS, YEARS_OPTIONS } from "@/lib/options";
import { locationLine, sideBadgeLabel } from "@/lib/provider-view";
import { requireProvider } from "@/lib/session";
import { fileUrl } from "@/lib/uploads";
import { CredentialsForm } from "../_components/CredentialsForm";
import { StepIntro } from "@/app/_components/StepIntro";
import { ProfilePreviewCard } from "../_components/ProfilePreviewCard";

export const metadata: Metadata = { title: "Experience and verification" };

const CAC_STATUS = { pending: "In review", approved: "Verified", rejected: "Not approved" } as const;

// Figma 439:9244 "Experience and verification" and 1209:181 (editing).
export default async function CredentialsPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { provider } = await requireProvider();
  const editing = (await searchParams).edit === "1" && !!provider.verificationSubmittedAt;

  return (
    <>
      <OnboardingStepper current={2} linked done={editing ? [0, 1] : undefined} />
      <Section tone="subtle" spacing="page" className={phone.phoneIntro}>
        <SplitLayout
          sideOffset={240}
          main={
            <>
              <StepIntro
                eyebrow="STEP 3 OF 4"
                saved
                editing={editing}
                title={
                  <>
                    {editing ? "Edit credentials" : "Add credentials"} <br />
                    and your logo
                  </>
                }
                lead={
                  editing
                    ? "Replace or remove anything you have uploaded. Your other details are kept, so there is nothing to start again."
                    : "Experience and qualifications help parents feel confident. Submit your CAC details to earn the Identity verified badge."
                }
              />
              <CredentialsForm
                action={saveCredentials.bind(null, editing)}
                editing={editing}
                options={{ years: YEARS_OPTIONS, businessTypes: BUSINESS_TYPE_OPTIONS }}
                initial={{
                  name: provider.name,
                  yearsExperience:
                    provider.yearsExperience === undefined ? "" : String(Math.min(provider.yearsExperience, 20)),
                  experienceSummary: provider.experienceSummary ?? "",
                  qualifications: (provider.qualifications ?? []).map((q) => ({
                    id: q.id,
                    title: q.title,
                    file: { name: q.file.name },
                  })),
                  logo: provider.logo && { name: provider.logo.name, src: fileUrl(provider.logo) },
                  cacNumber: provider.cac?.registrationNumber ?? "",
                  businessType: provider.cac?.businessType ?? "",
                  cacCertificate: provider.cac?.certificate && { name: provider.cac.certificate.name },
                  cacStatus: provider.verificationSubmittedAt ? CAC_STATUS[provider.status] : undefined,
                  safetyPolicy: provider.safetyPolicy && { name: provider.safetyPolicy.name },
                }}
              />
            </>
          }
          side={
            <>
              <ProfilePreviewCard
                name={provider.name}
                badge={sideBadgeLabel(provider, "credentials")}
                description={provider.description}
                location={locationLine(provider)}
              />
              <SideCard
                title="HOW VERIFICATION WORKS"
                items={[
                  "We match your CAC details to your profile",
                  "Checks usually take up to 2 working days",
                  "You can publish as Listed while we check",
                  "Documents are never shown to parents",
                ]}
              />
            </>
          }
        />
      </Section>
    </>
  );
}
