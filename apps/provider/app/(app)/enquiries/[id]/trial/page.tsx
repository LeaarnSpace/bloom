import { Breadcrumbs, Card, Section, SideCard, SplitLayout } from "@bloom/app-ui";
import { localDate } from "@bloom/core";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { agreeTrial } from "@/app/actions/enquiries";
import { firstName, trialMessage } from "@/lib/enquiry-view";
import { DURATION_OPTIONS, TIME_OPTIONS } from "@/lib/options";
import { StepIntro } from "@/app/_components/StepIntro";
import phone from "@/app/_components/phoneIntro.module.css";
import { findOwnListing, requireEnquiry } from "@/lib/session";
import { TrialForm, type TrialValues } from "../../_components/EnquiryForms";
import s from "../../_components/enquiries.module.css";

export const metadata: Metadata = { title: "Agree trial details" };

// Figma 439:9653 "Provider Agree trial details".
export default async function TrialPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { provider, enquiry } = await requireEnquiry(id);
  if (enquiry.trial) redirect(`/enquiries/${id}`);
  const listing = await findOwnListing(provider, enquiry.listingId);
  const name = firstName(enquiry.parent.name);

  // Start from the listing's next session where there is one.
  const today = localDate(new Date(), provider.timeZone);
  const sch = listing?.schedule;
  const first = sch?.kind === "recurring" ? sch.firstSession : sch?.date;
  const initial: TrialValues = {
    date: first && first >= today ? first : "",
    startTime: sch?.startTime ?? "",
    durationMinutes: "60",
    venue: listing?.address ?? "",
    whatToBring: "",
  };
  const example = initial.date && initial.startTime && initial.venue;

  return (
    <>
      <Breadcrumbs
        backHref={`/enquiries/${id}`}
        crumbs={[
          { label: "Enquiries", href: "/enquiries" },
          { label: enquiry.parent.name, href: `/enquiries/${id}` },
          { label: "Agree next steps" },
        ]}
      />
      <Section tone="subtle" spacing="page" className={phone.phoneIntro}>
        <SplitLayout
          sideOffset={245}
          main={
            <>
              <StepIntro
                eyebrow="NEXT STEPS"
                title={
                  <>
                    Agree trial <br />
                    details
                  </>
                }
                lead={
                  <>Confirm the time and place. {name} will see this in chat and can accept or suggest another time.</>
                }
              />
              <TrialForm
                action={agreeTrial.bind(null, id)}
                initial={initial}
                parentName={name}
                cancelHref={`/enquiries/${id}`}
                options={{ times: TIME_OPTIONS, durations: DURATION_OPTIONS }}
              />
            </>
          }
          side={
            <div className={s.sideColumn}>
              <Card variant="side" as="aside">
                <h2 className={s.quickLabel}>WHAT {name.toUpperCase()} WILL SEE</h2>
                <p className={s.previewBubble}>
                  {example
                    ? trialMessage({
                        date: initial.date,
                        startTime: initial.startTime,
                        durationMinutes: 60,
                        venue: initial.venue,
                        whatToBring: "",
                      })
                    : "Trial confirmed for the date, time and venue you choose, with what to bring."}
                </p>
              </Card>
              <SideCard
                title="AFTER THE TRIAL"
                items={[
                  `Bloom nudges ${name} for feedback`,
                  "Only attended parents can review",
                  "You can reply to reviews publicly",
                ]}
              />
            </div>
          }
        />
      </Section>
    </>
  );
}
