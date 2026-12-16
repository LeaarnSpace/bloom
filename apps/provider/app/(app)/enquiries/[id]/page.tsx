import { datesLine } from "@bloom/core";
import {
  ActivityCard,
  Avatar,
  Breadcrumbs,
  Card,
  Eyebrow,
  Icon,
  Pill,
  Section,
  SplitLayout,
  TextLink,
  formatFileSize,
  formatMessageTime,
} from "@bloom/app-ui";
import type { Metadata } from "next";
import { sendReply } from "@/app/actions/enquiries";
import { ENQUIRY_STATUS, ageBandLabel, firstName } from "@/lib/enquiry-view";
import { cardProps } from "@/lib/listing-view";
import { requireEnquiry } from "@/lib/session";
import { fileUrl } from "@/lib/uploads";
import { services } from "@/services";
import { ReplyForm } from "../_components/EnquiryForms";
import s from "../_components/enquiries.module.css";

export const metadata: Metadata = { title: "Enquiry" };

// Figma 439:9586 "Provider Review and respond": the thread with quick
// actions on the left; the parent, the listing and a suggestion on the right.
export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { provider, enquiry } = await requireEnquiry(id);
  const found = await services.listings.getById(enquiry.listingId);
  const listing = found?.providerId === provider.id ? found : null;
  const name = firstName(enquiry.parent.name);
  const status = ENQUIRY_STATUS[enquiry.status];
  const tz = provider.timeZone;
  const ended = enquiry.status === "closed" || enquiry.status === "inactive";
  const sentFiles = enquiry.messages.some((m) => m.from === "provider" && m.attachment);
  const dates = listing ? datesLine(listing).split(" · ").at(-1) : "";
  const age = enquiry.parent.childAge
    ? `Child’s age: ${enquiry.parent.childAge}.`
    : enquiry.parent.childAgeBand
      ? `Child’s age band: ${ageBandLabel(enquiry.parent.childAgeBand)}.`
      : "";

  return (
    <>
      <Breadcrumbs
        backHref="/enquiries"
        crumbs={[
          { label: "Enquiries", href: "/enquiries" },
          { label: enquiry.parent.name },
          { label: listing?.title ?? "Enquiry" },
        ]}
      />
      <Section spacing="content">
        <SplitLayout
          main={
            <div>
              <div className={s.thread}>
                <div className={s.threadHead}>
                  <Avatar name={enquiry.parent.name} size={48} />
                  <div className={s.threadWho}>
                    <h1 className={s.threadName}>{enquiry.parent.name}</h1>
                    <span className={s.threadMeta}>
                      Enquiry&nbsp;&nbsp;·&nbsp;&nbsp;started {formatMessageTime(enquiry.createdAt, tz)}
                    </span>
                  </div>
                  <Pill tone={status.tone}>{status.label}</Pill>
                </div>
                <ol className={s.messages}>
                  <li className={s.context}>
                    {name} enquired about {listing?.title ?? "a listing you removed"}
                    {dates ? ` (${dates})` : ""}. {age}
                  </li>
                  {enquiry.messages.map((m) => (
                    <li key={m.id} className={`${s.msg} ${m.from === "provider" ? s.msgMine : ""}`}>
                      <div className={s.bubble}>
                        {m.body}
                        {m.attachment && (
                          <a href={fileUrl(m.attachment)} className={s.attachment} target="_blank" rel="noreferrer">
                            <Icon name="file" />
                            <span>
                              {m.attachment.name}
                              <small>{formatFileSize(m.attachment.size)}</small>
                            </span>
                          </a>
                        )}
                      </div>
                      <span className={s.msgMeta}>
                        {formatMessageTime(m.at, tz)}&nbsp;&nbsp;·&nbsp;&nbsp;
                        {m.from === "parent"
                          ? enquiry.parent.name
                          : m.kind === "trial"
                            ? "Trial details sent"
                            : m.kind === "follow_up"
                              ? "Follow-up sent"
                              : "Sent"}
                      </span>
                    </li>
                  ))}
                </ol>
                <ReplyForm
                  action={sendReply.bind(null, id)}
                  parentName={name}
                  trialHref={enquiry.trial ? undefined : `/enquiries/${id}/trial`}
                  canSendSafety={!!provider.safetyPolicy}
                  canSendPrice={!!listing?.priceList}
                />
              </div>
              <div className={s.under}>
                {ended ? (
                  <span className={s.footnote}>
                    This enquiry is {enquiry.status === "closed" ? "closed" : "inactive"}. It reopens if {name} writes
                    back, or when you reply.
                  </span>
                ) : (
                  <TextLink href={`/enquiries/${id}/follow-up`} size="sm" arrow="forward">
                    {enquiry.status === "awaiting_parent"
                      ? `No reply from ${name}? Follow up or close`
                      : "Close or leave inactive"}
                  </TextLink>
                )}
              </div>
            </div>
          }
          side={
            <div className={s.sideColumn}>
              <Card variant="side" as="aside">
                <h2 className={s.quickLabel}>ABOUT THIS PARENT</h2>
                <dl className={s.facts}>
                  <div>
                    <dt>Parent</dt>
                    <dd>{enquiry.parent.name}</dd>
                  </div>
                  {enquiry.parent.childAgeBand && (
                    <div>
                      <dt>Child’s age band</dt>
                      <dd>{ageBandLabel(enquiry.parent.childAgeBand)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Phone</dt>
                    <dd>{enquiry.parent.phoneVerified ? "Verified" : "Not verified"}</dd>
                  </div>
                  {enquiry.parent.area && (
                    <div>
                      <dt>Area</dt>
                      <dd>{enquiry.parent.area}</dd>
                    </div>
                  )}
                </dl>
              </Card>
              {listing && <ActivityCard {...cardProps(listing)} href={`/listings/${listing.id}/preview`} />}
              {enquiry.status === "new" && !sentFiles && (provider.safetyPolicy || listing?.priceList) && (
                <aside className={s.suggested}>
                  <Eyebrow>SUGGESTED</Eyebrow>
                  <p>Parents often want reassurance on safety and cost — attach your policy or price list.</p>
                </aside>
              )}
            </div>
          }
        />
      </Section>
    </>
  );
}
