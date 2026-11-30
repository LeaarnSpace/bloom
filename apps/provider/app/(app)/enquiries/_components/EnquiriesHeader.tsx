import {
  ChipTabs,
  Eyebrow,
  PageTitle,
  Pill,
  Section,
  StatRow,
  StatTile,
  UnderlineTabs,
  type ChartTone,
  type TabItem,
} from "@bloom/app-ui";
import type { ReactNode } from "react";
import s from "./enquiries.module.css";

// Shared top of the Chats (439:9493) and Leads (852:17196) pages: eyebrow,
// title, the Chats / Leads switch, four summary tiles and the filter tabs.
export function EnquiriesHeader({
  view,
  title,
  pro,
  chats,
  leads,
  stats,
  tabs,
  currentTab,
}: {
  view: "chats" | "leads";
  title: string;
  pro: boolean;
  chats: number;
  leads: number;
  stats: { value: ReactNode; label: string; tone?: ChartTone }[];
  tabs: TabItem[];
  currentTab: string;
}) {
  return (
    <Section tone="subtle" spacing="intro" className={s.header}>
      <div className={s.eyebrowRow}>
        <Eyebrow>ENQUIRIES</Eyebrow>
        {view === "leads" && <Pill tone={pro ? "pro" : "info"}>{pro ? "Pro plan" : "Free plan"}</Pill>}
      </div>
      <PageTitle>{title}</PageTitle>
      <div className={s.switch}>
        <ChipTabs
          label="Enquiry type"
          current={view === "chats" ? "/enquiries" : "/enquiries/leads"}
          items={[
            { href: "/enquiries", label: "Chats", count: chats },
            { href: "/enquiries/leads", label: "Leads", count: leads },
          ]}
        />
        <Pill tone="pro">Pro</Pill>
      </div>
      <StatRow>
        {stats.map((st) => (
          <StatTile key={st.label} value={st.value} label={st.label} tone={st.tone} />
        ))}
      </StatRow>
      <div className={s.tabs}>
        <UnderlineTabs label="Filter" items={tabs} current={currentTab} />
      </div>
    </Section>
  );
}
