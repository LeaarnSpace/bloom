import { Avatar, EmptyState, Pill, Section, TextLink, formatStamp } from "@bloom/app-ui";
import type { EnquiryStatus } from "@bloom/core";
import type { Metadata } from "next";
import { getEntitlement } from "@/lib/plan";
import { ENQUIRY_STATUS, enquirySummary, typicalReplyTime } from "@/lib/enquiry-view";
import { requireProvider } from "@/lib/session";
import { services } from "@/services";
import { EnquiriesHeader } from "./_components/EnquiriesHeader";
import s from "./_components/enquiries.module.css";

export const metadata: Metadata = { title: "Enquiries" };

const FILTERS: { key: string; label: string; statuses: EnquiryStatus[] }[] = [
  { key: "new", label: "New", statuses: ["new"] },
  { key: "awaiting", label: "Awaiting parent", statuses: ["awaiting_parent"] },
  { key: "trial", label: "Trial agreed", statuses: ["trial_agreed"] },
  { key: "closed", label: "Closed", statuses: ["closed", "inactive"] },
];

// Figma 439:9493 "Provider Enquiries inbox". Newest activity first.
export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { provider } = await requireProvider();
  const { status } = await searchParams;
  const [all, leads, listings, entitlement] = await Promise.all([
    services.enquiries.listByProvider(provider.id),
    services.enquiries.listLeads(provider.id),
    services.listings.listByProvider(provider.id),
    getEntitlement(provider),
  ]);
  const titles = new Map(listings.map((l) => [l.id, l.title]));
  const count = (statuses: EnquiryStatus[]) => all.filter((e) => statuses.includes(e.status)).length;
  const filter = FILTERS.find((f) => f.key === status);
  const shown = filter ? all.filter((e) => filter.statuses.includes(e.status)) : all;
  const open = count(["new"]);

  return (
    <>
      <EnquiriesHeader
        view="chats"
        title="Parent enquiries"
        entitlement={entitlement}
        chats={open}
        leads={leads.length}
        stats={[
          { value: count(["new"]), label: "New enquiries", tone: "blue" },
          { value: typicalReplyTime(all), label: "Typical reply time", tone: "purple" },
          { value: count(["awaiting_parent"]), label: "Awaiting parent", tone: "amber" },
          { value: count(["trial_agreed"]), label: "Trial agreed", tone: "green" },
        ]}
        currentTab={filter ? `/enquiries?status=${filter.key}` : "/enquiries"}
        tabs={[
          { href: "/enquiries", label: "All", count: all.length },
          ...FILTERS.map((f) => ({ href: `/enquiries?status=${f.key}`, label: f.label, count: count(f.statuses) })),
        ]}
      />
      <Section spacing="content">
        {shown.length === 0 ? (
          <EmptyState title={all.length ? "Nothing here right now" : "No enquiries yet"}>
            {all.length
              ? "Enquiries with this status will show here."
              : "When a parent writes to you from a listing, the conversation shows here."}
          </EmptyState>
        ) : (
          <ul className={s.list}>
            {shown.map((e) => {
              const st = ENQUIRY_STATUS[e.status];
              return (
                <li key={e.id} className={s.row}>
                  <Avatar name={e.parent.name} size={48} />
                  <div className={s.rowText}>
                    <div className={s.rowTop}>
                      <span className={s.rowName}>{e.parent.name}</span>
                      <span className={s.rowAbout}>about {titles.get(e.listingId) ?? "a removed listing"}</span>
                    </div>
                    <span className={s.rowSummary}>{enquirySummary(e)}</span>
                  </div>
                  <div className={s.rowEnd}>
                    <span className={s.stamp}>{formatStamp(e.updatedAt, provider.timeZone)}</span>
                    <Pill tone={st.tone}>{st.label}</Pill>
                    <TextLink href={`/enquiries/${e.id}`} size="md" arrow="forward">
                      Open<span className="visually-hidden"> enquiry from {e.parent.name}</span>
                    </TextLink>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </>
  );
}
