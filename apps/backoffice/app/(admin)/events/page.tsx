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
import { Badge, ButtonLink, NavIcon, RowTitle, StatusBadge, type Column } from "@/ui";
import { ListPage } from "../_components/ListPage";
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
  // Every status in one read (grouped by status, each oldest first), plus open report counts.
  const [all, openReports] = await Promise.all([events.listByStatuses(EVENT_STATUSES), eventReports.openCounts()]);
  const searched = all.filter((e) =>
    matchesQuery(q, [e.title, e.organiserName, e.summary, e.area, e.state, e.genre, e.venueName]),
  );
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
    <ListPage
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
      views={EVENT_VIEW_TABS}
      view={status}
      viewLabel={(st) => EVENT_VIEW_LABELS[st]}
      viewCount={(st) => counts[st] ?? 0}
      viewHref={href}
      deleted={deleted}
      searchLabel="Search events"
      searchPlaceholder="Title, organiser, area or genre"
      q={q}
      keep={{ status }}
      emptyTitle={
        q
          ? "No events match your search"
          : status === "pending"
            ? "No events waiting for review"
            : status === "past"
              ? "No past events"
              : "No events here yet"
      }
      emptyText={
        q
          ? "Try another word."
          : status === "pending"
            ? "New events from organisers and imports will appear here."
            : status === "past"
              ? "Events move here, from every tab, once their last day has gone. They stay off the site."
              : undefined
      }
      noun="events"
      columns={columns}
      rows={shown}
      rowKey={(e) => e.id}
      rowHref={(e) => `/events/${e.id}`}
    />
  );
}
