import type { Metadata } from "next";
import Link from "next/link";
import { ageRangeLabel, type BloomEvent, type EventStatus } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { countByStatus, firstParam, matchesQuery } from "@/lib/data";
import {
  EVENT_SOURCE_LABELS,
  EVENT_STATUS_LABELS,
  EVENT_STATUS_TABS,
  formatPriceShort,
  parseEventStatus,
  whenLabel,
} from "@/lib/event-labels";
import { formatDate } from "@/lib/format";
import { eventServices } from "@/services";
import {
  Badge,
  ButtonLink,
  NavIcon,
  DataTable,
  EmptyState,
  FilterTabs,
  Notice,
  PageBody,
  PageHeader,
  RowTitle,
  SearchForm,
  StatusBadge,
  type Column,
} from "@/ui";
import s from "../lists.module.css";

export const metadata: Metadata = { title: "Events · Bloom back office" };

type Params = Record<string, string | string[] | undefined>;

// ?status= pending (default, the approval queue) | approved | rejected | removed | all; ?q= search.
export default async function EventsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const rawStatus = firstParam(params.status);
  const status = rawStatus === "all" ? "all" : (parseEventStatus(rawStatus) ?? "pending");
  const deleted = firstParam(params.deleted);
  const q = firstParam(params.q)?.trim() || undefined;

  const { events, eventReports } = eventServices();
  // One query per status (each oldest first), plus open report counts.
  const [groups, openReports] = await Promise.all([
    Promise.all(EVENT_STATUS_TABS.map((st) => events.listByStatus(st))),
    eventReports.openCounts(),
  ]);
  const searched = groups
    .flat()
    .filter((e) => matchesQuery(q, [e.title, e.organiserName, e.summary, e.area, e.state, e.genre, e.venueName]));
  const counts = countByStatus(searched);
  // The queue stays first come, first served; other views show the newest first.
  const shown =
    status === "pending"
      ? searched.filter((e) => e.status === "pending")
      : searched
          .filter((e) => status === "all" || e.status === status)
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const href = (st: string) => `/events?${new URLSearchParams({ status: st, ...(q ? { q } : {}) })}`;
  const columns: Column<BloomEvent>[] = [
    {
      header: "Event",
      cell: (e) => (
        <span className={s.titleCell}>
          <RowTitle
            href={`/events/${e.id}`}
            title={e.title}
            subtitle={`${e.organiserName} · ${ageRangeLabel(e.ageMin, e.ageMax)}`}
            imageSrc={e.imageUrl}
            shape="square"
          />
        </span>
      ),
    },
    {
      header: "When",
      cell: (e) => (
        <span className={s.primary}>
          {whenLabel(e)}
          <span className={s.muted}>
            {e.startTime}–{e.endTime}
          </span>
        </span>
      ),
    },
    { header: "Where", cell: (e) => (e.online ? "Online" : [e.area, e.state].filter(Boolean).join(", ")) },
    {
      header: "Status",
      cell: (e) => (
        <span className={s.badges}>
          <StatusBadge status={e.status} />
          {e.tier === "spotlight" && <Badge tone="yellow">Spotlight</Badge>}
          {openReports[e.id] && (
            <Badge tone="red">
              {openReports[e.id]} open {openReports[e.id] === 1 ? "report" : "reports"}
            </Badge>
          )}
        </span>
      ),
    },
    { header: "Price", align: "end", cell: (e) => <span className={s.amount}>{formatPriceShort(e)}</span> },
    {
      header: "Source",
      cell: (e) => (
        <span className={s.primary}>
          {EVENT_SOURCE_LABELS[e.source]}
          <span className={s.muted}>{formatDate(e.createdAt)}</span>
        </span>
      ),
    },
    {
      header: "Actions",
      cell: (e) => (
        <span className={s.links}>
          <Link href={`/events/${e.id}`}>{e.status === "pending" ? "Review" : "View"}</Link>
          <Link href={`/events/${e.id}/edit`}>Edit</Link>
        </span>
      ),
    },
  ];

  const tabs: (EventStatus | "all")[] = [...EVENT_STATUS_TABS, "all"];
  return (
    <>
      <PageHeader
        eyebrow="What’s on"
        title="Events"
        description="Events from organisers, the team and imports wait here until approved. Only approved events are on bloom.ng/events."
        actions={
          <>
            <ButtonLink href="/events/import" variant="secondary">
              <NavIcon name="upload" size={16} />
              Import
            </ButtonLink>
            <ButtonLink href="/events/new">+ Add event</ButtonLink>
          </>
        }
      >
        <FilterTabs
          label="Filter by status"
          tabs={tabs.map((st) => ({
            href: href(st),
            label: st === "all" ? "All" : EVENT_STATUS_LABELS[st],
            count: counts[st] ?? 0,
            current: st === status,
          }))}
        />
      </PageHeader>
      <PageBody>
        {deleted && <Notice tone="success">Deleted “{deleted}”.</Notice>}
        <SearchForm
          label="Search events"
          placeholder="Title, organiser, area or genre"
          defaultValue={q}
          keep={{ status }}
        />
        {shown.length === 0 ? (
          <EmptyState
            title={
              q
                ? "No events match your search"
                : status === "pending"
                  ? "No events waiting for review"
                  : "No events here yet"
            }
          >
            {q
              ? "Try another word."
              : status === "pending"
                ? "New events from organisers and imports will appear here."
                : undefined}
          </EmptyState>
        ) : (
          <DataTable
            caption={`${status === "all" ? "All" : EVENT_STATUS_LABELS[status]} events${q ? ` matching “${q}”` : ""}, ${shown.length} shown`}
            columns={columns}
            rows={shown}
            rowKey={(e) => e.id}
            rowHref={(e) => `/events/${e.id}`}
          />
        )}
      </PageBody>
    </>
  );
}
