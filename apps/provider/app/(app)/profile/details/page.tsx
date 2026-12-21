import { SideCard, SplitLayout, Section } from "@bloom/app-ui";
import type { Metadata } from "next";
import phone from "@/app/_components/phoneIntro.module.css";
import { OnboardingStepper } from "@/app/_components/OnboardingStepper";
import { saveProfileDetails } from "@/app/actions/profile";
import { areaValue, getAreaOptions } from "@/lib/areas";
import { CATEGORY_OPTIONS } from "@/lib/options";
import { displayPhone, locationLine, sideBadgeLabel } from "@/lib/provider-view";
import { getCurrentProvider, requireUser } from "@/lib/session";
import { StepIntro } from "@/app/_components/StepIntro";
import { ProfileForm } from "../_components/ProfileForm";
import { ProfilePreviewCard } from "../_components/ProfilePreviewCard";

export const metadata: Metadata = { title: "Your profile details" };

// Figma 439:9173 "Create profile" and 1209:2 "Create profile (editing)".
export default async function ProfileDetailsPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const [, provider, areas] = await Promise.all([requireUser(), getCurrentProvider(), getAreaOptions()]);
  // Editing applies once the details were submitted (step 3 reached).
  const editing = (await searchParams).edit === "1" && !!provider?.verificationSubmittedAt;

  return (
    <>
      <OnboardingStepper current={1} linked={!!provider} done={editing ? [0, 2] : undefined} />
      <Section tone="subtle" spacing="page" className={phone.phoneIntro}>
        <SplitLayout
          sideOffset={240}
          main={
            <>
              <StepIntro
                eyebrow="STEP 2 OF 4"
                saved={!!provider}
                editing={editing}
                title={
                  editing ? (
                    <>
                      Edit your <br />
                      profile details
                    </>
                  ) : (
                    <>
                      Tell parents <br />
                      who you are
                    </>
                  )
                }
                lead={
                  editing
                    ? "Update anything you have already submitted. Your documents and the other steps are kept."
                    : "Add the basics. You can change these any time, and nothing is public until you publish."
                }
              />
              <ProfileForm
                action={saveProfileDetails.bind(null, editing)}
                editing={editing}
                areaLabel={provider?.city ? `Area in ${provider.city}` : "Area"}
                options={{ categories: CATEGORY_OPTIONS, areas }}
                initial={{
                  name: provider?.name ?? "",
                  category: provider?.category ?? "",
                  description: provider?.description ?? "",
                  phone: displayPhone(provider?.phone).replace(/\s+/g, " "),
                  whatsappMode: provider?.whatsapp ? "other" : "same",
                  whatsapp: displayPhone(provider?.whatsapp).replace(/\s+/g, " "),
                  publicEmail: provider?.publicEmail ?? "",
                  website: provider?.website ?? "",
                  area: areaValue(provider?.city, provider?.area),
                }}
              />
            </>
          }
          side={
            <>
              <ProfilePreviewCard
                name={provider?.name ?? ""}
                badge={sideBadgeLabel(provider, "details")}
                description={provider?.description}
                location={provider ? locationLine(provider) : undefined}
                website={provider?.website}
              />
              <SideCard
                title="TIPS FOR A STRONG PROFILE"
                items={[
                  "Say who you teach and what children will gain",
                  "Use a plain, friendly tone",
                  "Give a phone or WhatsApp parents can reach",
                ]}
              />
            </>
          }
        />
      </Section>
    </>
  );
}
