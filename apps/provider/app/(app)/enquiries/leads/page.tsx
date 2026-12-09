import {
  Avatar,
  ButtonLink,
  EmptyState,
  Icon,
  Pill,
  PromoBanner,
  Section,
  TextLink,
  formatStamp,
  localDay,
} from "@bloom/app-ui";
import { addDays, hasFeature, type LeadIntent } from "@bloom/core";
import type { Metadata } from "next";
import { getEntitlement } from "@/lib/plan";
import { LEAD_INTENT, leadDetails } from "@/lib/enquiry-view";
import { requireProvider } from "@/lib/session";
import { services } from "@/services";
import { EnquiriesHeader } from "../_components/EnquiriesHeader";
import s from "../_components/enquiries.module.css";

export const metadata: Metadata = { title: "Leads" };

const INTENTS: { key: string; intent: LeadIntent }[] = [
  { key: "interested", intent: "interested" },
  { key: "info", intent: "request_info" },
  { key: "trial", intent: "book_trial" },
  { key: "waitlist", intent: "join_waitlist" },
];

// Figma 852:17196 "Leads inbox (Free)": counts and intents, parent details
// locked. On Pro (852:16871) the same rows show what the parent shared.
export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ intent?: string }> }) {
  const { provider } = await requireProvider();
  const { intent } = await searchParams;
  const [enquiries, leads, listings, entitlement] = await Promise.all([
    services.enquiries.listByProvider(provider.id),
    services.enquiries.listLeads(provider.id),
    services.listings.listByProvider(provider.id),
    getEntitlement(provider),
  ]);
  // Parent details are the lead inbox feature; the counts and intents are on every plan.
  const details = hasFeature(entitlement, "lead_inbox");
  const titles = new Map(listings.map((l) => [l.id, l.title]));
  const count = (i: LeadIntent) => leads.filter((l) => l.intent === i).length;
  const filter = INTENTS.find((f) => f.key === intent);
  const shown = filter ? leads.filter((l) => l.intent === filter.intent) : leads;
  // "This month" = the last 30 calendar days in the provider's zone.
  const since = addDays(localDay(new Date(), provider.timeZone), -29);
  const recent = leads.filter((l) => localDay(l.at, provider.timeZone) >= since).length;
  const open = enquiries.filter((e) => e.status === "new").length;

  return (
    <>
      <EnquiriesHeader
        view="leads"
        title="Parent leads"
        entitlement={entitlement}
        chats={open}
        leads={leads.length}
        stats={[
          { value: recent, label: "New leads this month", tone: "blue" },
          { value: count("interested"), label: "Interested", tone: "purple" },
          { value: count("book_trial"), label: "Trial requests", tone: "green" },
          { value: count("join_waitlist"), label: "On a waitlist", tone: "amber" },
        ]}
        currentTab={filter ? `/enquiries/leads?intent=${filter.key}` : "/enquiries/leads"}
        tabs={[
          { href: "/enquiries/leads", label: "All", count: leads.length },
          ...INTENTS.map((f) => ({
            href: `/enquiries/leads?intent=${f.key}`,
            label: LEAD_INTENT[f.intent].label,
            count: count(f.intent),
          })),
        ]}
      />
      <Section spacing="content">
        <div className={s.stack}>
          {entitlement.plan === "free" && (
            <PromoBanner
              title={`${recent} parent${recent === 1 ? "" : "s"} showed interest this month`}
              action={<ButtonLink href="/plans">Upgrade to Pro</ButtonLink>}
            >
              Upgrade to Pro to see their first name, area, child’s age band and preferred days, and to reply.
            </PromoBanner>
          )}
          {shown.length === 0 ? (
            <EmptyState title={leads.length ? "Nothing here right now" : "No leads yet"}>
              {leads.length
                ? "Leads of this kind will show here."
                : "When a parent shows interest in a listing, it is counted here."}
            </EmptyState>
          ) : (
            <ul className={s.list}>
              {shown.map((l) => {
                const kind = LEAD_INTENT[l.intent];
                return (
                  <li key={l.id} className={s.row}>
                    {details ? (
                      <Avatar name={l.parent.name} size={48} />
                    ) : (
                      <span className={s.lockTile}>
                        <Icon name="lock" />
                      </span>
                    )}
                    <div className={s.rowText}>
                      <div className={s.rowTop}>
                        {details ? (
                          <span className={s.rowName}>{l.parent.name}</span>
                        ) : (
                          <span className={s.rowHidden}>Parent details hidden</span>
                        )}
                        <Pill tone={kind.tone}>{kind.label}</Pill>
                        <span className={s.rowAbout}>about {titles.get(l.listingId) ?? "a removed listing"}</span>
                      </div>
                      <span className={s.rowSummary}>
                        {details
                          ? leadDetails(l) || "No extra details shared"
                          : "Area, age band and preferred days are shared with Pro providers"}
                      </span>
                    </div>
                    <div className={s.rowEnd}>
                      <span className={s.stamp}>{formatStamp(l.at, provider.timeZone)}</span>
                      {!details && (
                        <TextLink href="/plans" size="sm" arrow="forward">
                          Upgrade to see
                        </TextLink>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p className={s.footnote}>
            Parents choose what to share. Pro providers see first name, area, child’s age band and preferred days.
          </p>
        </div>
      </Section>
    </>
  );
}
