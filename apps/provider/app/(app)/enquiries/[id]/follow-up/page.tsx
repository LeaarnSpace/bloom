import {
  Alert,
  Breadcrumbs,
  ButtonRow,
  Card,
  Eyebrow,
  Section,
  SideCard,
  SplitLayout,
  formatDuration,
  formatStamp,
} from "@bloom/app-ui";
import type { Metadata } from "next";
import { StepIntro } from "@/app/_components/StepIntro";
import { SubmitButton } from "@/app/_components/SubmitButton";
import { sendFollowUp, setEnquiryStatus } from "@/app/actions/enquiries";
import { firstName } from "@/lib/enquiry-view";
import { requireEnquiry } from "@/lib/session";
import { services } from "@/services";
import { FollowUpForm } from "../../_components/EnquiryForms";
import s from "../../_components/enquiries.module.css";

export const metadata: Metadata = { title: "Follow up or close" };

// Figma 439:9698 "Provider Follow up or close".
export default async function FollowUpPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { provider, enquiry } = await requireEnquiry(id);
  const found = await services.listings.getById(enquiry.listingId);
  const title = found?.providerId === provider.id ? found.title : "your programme";
  const name = firstName(enquiry.parent.name);
  const tz = provider.timeZone;
  const on = (iso: string) => {
    const stamp = formatStamp(iso, tz);
    return /^\d/.test(stamp) && stamp.includes(":") ? "today" : stamp === "Yesterday" ? "yesterday" : `on ${stamp}`;
  };

  const firstParent = enquiry.messages.find((m) => m.from === "parent");
  const lastProvider = [...enquiry.messages].reverse().find((m) => m.from === "provider");
  const last = enquiry.messages.at(-1);
  const waiting = last?.from === "provider";
  const history = [
    firstParent && `${name} asked about ${title} ${on(firstParent.at)}`,
    lastProvider && `You replied ${on(lastProvider.at)}`,
    waiting && last && `No reply since — ${formatDuration(Date.now() - Date.parse(last.at))}`,
  ].filter((x): x is string => !!x);

  return (
    <>
      <Breadcrumbs
        backHref={`/enquiries/${id}`}
        crumbs={[
          { label: "Enquiries", href: "/enquiries" },
          { label: enquiry.parent.name, href: `/enquiries/${id}` },
          { label: "Follow up" },
        ]}
      />
      <Section tone="subtle" spacing="page">
        <SplitLayout
          sideOffset={329}
          main={
            <>
              <StepIntro
                eyebrow="NOT PROCEEDING"
                title={
                  <>
                    {waiting ? (
                      <>
                        {name} hasn’t
                        <br />
                        replied yet
                      </>
                    ) : (
                      "Follow up or close"
                    )}
                  </>
                }
                lead={
                  <>
                    It is fine if a parent decides not to go ahead. You can send one friendly follow-up, or close the
                    enquiry.
                  </>
                }
              />
              <Card variant="form">
                <Eyebrow>OPTION 1&nbsp;&nbsp;·&nbsp;&nbsp;OPTIONAL FOLLOW-UP</Eyebrow>
                {enquiry.followUpSentAt ? (
                  <Alert tone="info">
                    You sent a follow-up {on(enquiry.followUpSentAt)}. We limit follow-ups to one per enquiry, so
                    parents are never pressured.
                  </Alert>
                ) : (
                  <FollowUpForm
                    action={sendFollowUp.bind(null, id)}
                    parentName={name}
                    defaultBody={`Hi ${name}, just checking whether you have any more questions about ${title}. Happy to help whenever suits you.`}
                  />
                )}
              </Card>
              <Card variant="form">
                <Eyebrow>OPTION 2&nbsp;&nbsp;·&nbsp;&nbsp;CLOSE OR LEAVE INACTIVE</Eyebrow>
                <p className={s.optionBody}>
                  The conversation stays visible to both of you. You can reopen it if {name} writes back.
                </p>
                <ButtonRow>
                  <form action={setEnquiryStatus.bind(null, id, "closed")} className={s.inlineForm}>
                    <SubmitButton variant="secondary">Close enquiry</SubmitButton>
                  </form>
                  <form action={setEnquiryStatus.bind(null, id, "inactive")} className={s.inlineForm}>
                    <SubmitButton variant="secondary">Leave inactive</SubmitButton>
                  </form>
                </ButtonRow>
              </Card>
            </>
          }
          side={<SideCard title="ENQUIRY HISTORY" items={history} />}
        />
      </Section>
    </>
  );
}
