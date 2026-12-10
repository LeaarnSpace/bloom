import type { Metadata } from "next";
import Link from "next/link";
import { EVENT_STATUSES, ageRangeLabel, platformToday, type BloomEvent, firstParam } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { countByStatus, matchesQuery } from "@/lib/data";
import {
  EVENT_SOURCE_LABELS,
  EVENT_VIEW_LABELS,
  EVENT_VIEW_TABS,
  formatPriceShort,
  parseEventView,
  splitPast,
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

// ?status= pending (default, the approval queue) | approved | rejected | removed
// (each only events still to happen) | past (every event that has ended) | all;
// ?q= search.
export default async function EventsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const rawStatus = firstParam(params.status);
  const status = parseEventView(rawStatus) ?? "pending";
  const deleted = firstParam(params.deleted);
  const q = firstParam(params.q)?.trim() || undefined;

  const { events, eventReports } = eventServices();
  // One query per status (each oldest first), plus open report counts.
  const [groups, openReports] = await Promise.all([
    Promise.all(EVENT_STATUSES.map((st) => events.listByStatus(st))),
    eventReports.openCounts(),
  ]);
  const searched = groups
    .flat()
    .filter((e) => matchesQuery(q, [e.title, e.organiserName, e.summary, e.area, e.state, e.genre, e.venueName]));
  const today = platformToday();
  const { current, past } = splitPast(searched, today);
  const ended = new Set(past.map((e) => e.id));
  const counts: Record<string, number> = { ...countByStatus(current), past: past.length, all: searched.length };
  const inView = status === "all" ? searched : status === "past" ? past : current.filter((e) => e.status === status);
  // The queue stays first come, first served; other views show the newest first.
  const shown = status === "pending" ? inView : [...inView].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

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
          {ended.has(e.id) && <Badge tone="grey">Ended</Badge>}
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
          tabs={EVENT_VIEW_TABS.map((st) => ({
            href: href(st),
            label: EVENT_VIEW_LABELS[st],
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
                  : status === "past"
                    ? "No past events"
                    : "No events here yet"
            }
          >
            {q
              ? "Try another word."
              : status === "pending"
                ? "New events from organisers and imports will appear here."
                : status === "past"
                  ? "Events move here, from every tab, once their last day has gone. They stay off the site."
                  : undefined}
          </EmptyState>
        ) : (
          <DataTable
            caption={`${EVENT_VIEW_LABELS[status]} events${q ? ` matching “${q}”` : ""}, ${shown.length} shown`}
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
