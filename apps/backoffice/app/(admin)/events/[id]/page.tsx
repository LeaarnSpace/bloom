import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  ageRangeLabel,
  EVENT_TYPE_LABELS,
  genreGroup,
  hasEnded,
  lastDate,
  platformToday,
  REPORT_CONCERN_LABELS,
  firstParam,
} from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { EVENT_SOURCE_LABELS, formatPrice, repeatLabel } from "@/lib/event-labels";
import { formatDateTime, formatLocalDay } from "@/lib/format";
import { services, eventServices } from "@/services";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  ConfirmDialog,
  DescriptionList,
  Notice,
  PageBody,
  PageHeader,
  SplitLayout,
  StatusBadge,
  TextArea,
} from "@/ui";
import { ReviewPanel } from "../../_components/ReviewPanel";
import { deleteEvent, removeEvent, resolveReport, reviewEvent } from "../actions";
import { PictureFetch } from "./PictureFetch";
import { PictureCrop } from "./PictureCrop";
import s from "../events.module.css";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// Read once per request: the title and the page share it.
const getEvent = cache((id: string) => eventServices().events.getById(id));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireAdmin();
  const { id } = await params;
  const event = await getEvent(id);
  return { title: `${event?.title ?? "Event"} · Bloom back office` };
}

const DECIDED: Record<string, string> = {
  approved: "Event approved. It is on the site.",
  rejected: "Event rejected.",
  removed: "Event taken off the site. Approve it to put it back.",
};

const STATUS_SENTENCE: Record<string, string> = {
  pending: "It is waiting for review.",
  approved: "It is approved and on the site.",
  rejected: "It is rejected.",
  removed: "It is off the site.",
};

export default async function EventPage({ params, searchParams }: Props) {
  await requireAdmin();
  const { id } = await params;
  const query = await searchParams;
  const decided = firstParam(query.decided);
  const saved = firstParam(query.saved) === "1";
  const noPicture = firstParam(query.nopicture);
  const alreadyRemoved = firstParam(query.already) === "removed";

  const { events, eventReports } = eventServices();
  const [event, reports, history, pending] = await Promise.all([
    getEvent(id),
    eventReports.listForEvent(id),
    services.reviewLog.history("event", id),
    events.listByStatus("pending"),
  ]);
  if (!event) notFound();
  const today = platformToday();
  // The next current event in the queue: ended ones wait under Past instead.
  const next = pending.find((e) => e.id !== id && !hasEnded(e, today));
  const ended = hasEnded(event, today);
  const last = lastDate(event);
  const open = reports.filter((r) => !r.resolvedAt);
  const place = event.online
    ? "Online"
    : [event.venueName, event.venueAddress, event.area, event.state].filter(Boolean).join(", ");

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/events">Events</Link> <span aria-hidden="true">·</span> <StatusBadge status={event.status} />
            {event.tier === "spotlight" && <Badge tone="yellow">Spotlight</Badge>}
          </>
        }
        title={event.title}
        description={
          <>
            {event.organiserName} · {EVENT_SOURCE_LABELS[event.source]} · added {formatDateTime(event.createdAt)}
          </>
        }
        actions={
          <>
            {event.status === "approved" && (
              <ButtonLink
                href={`${env.siteUrl}/events/${event.slug}`}
                variant="secondary"
                target="_blank"
                rel="noreferrer"
              >
                View on site
              </ButtonLink>
            )}
            <ButtonLink href={`/events/${event.id}/edit`} variant="secondary">
              Edit event
            </ButtonLink>
            {event.status !== "removed" && (
              <ConfirmDialog
                triggerLabel="Take off site"
                title={`Take “${event.title}” off the site?`}
                confirmLabel="Take off site"
                action={removeEvent.bind(null, event.id)}
              >
                <p>
                  Parents who open its link see “This event has ended or been removed”. The record stays here, and
                  approving it again puts it back.
                </p>
                <TextArea name="note" label="Reason (kept with the event)" rows={3} maxLength={500} />
              </ConfirmDialog>
            )}
            <ConfirmDialog
              triggerLabel="Delete"
              title={`Delete “${event.title}”?`}
              confirmLabel="Delete event"
              action={deleteEvent.bind(null, event.id, event.title)}
            >
              It is deleted with its reports. This can’t be undone. To hide it but keep the record, take it off the site
              instead.
            </ConfirmDialog>
          </>
        }
      />
      <PageBody>
        {saved && <Notice tone="success">Event saved. {STATUS_SENTENCE[event.status]}</Notice>}
        {ended && (
          <Notice>
            <strong>This event has ended{last ? ` (its last day was ${formatLocalDay(last)})` : ""}.</strong> It isn’t
            shown on the site whatever its status, and it’s listed under Past.
            {event.status === "pending" || event.status === "removed"
              ? " Approving it won’t put it back on the site unless you edit it to a date that hasn’t passed."
              : ""}
          </Notice>
        )}
        {noPicture && (
          <Notice tone="error">
            <strong>No picture from the organiser’s page.</strong> {noPicture.slice(0, 200)}
          </Notice>
        )}
        {alreadyRemoved && <Notice>Nothing changed: this event was already off the site.</Notice>}
        {decided && DECIDED[decided] && (
          <Notice tone="success">
            {DECIDED[decided]}{" "}
            {next ? (
              <Link href={`/events/${next.id}`}>Review next pending event: {next.title} →</Link>
            ) : (
              "No other events are waiting."
            )}
          </Notice>
        )}
        {open.length > 0 && (
          <Notice tone="error">
            {open.length} open {open.length === 1 ? "report" : "reports"} from parents. See{" "}
            <a href="#reports">Reports</a>.
          </Notice>
        )}
        <SplitLayout
          main={
            <>
              <Card aria-labelledby="summary">
                <CardHeader id="summary" eyebrow={EVENT_TYPE_LABELS[event.type]} title="What parents see" />
                {event.imageUrl || event.pageImageUrl ? (
                  <PictureCrop
                    // A new picture starts the editor afresh.
                    key={`${event.imageUrl}|${event.pageImageUrl}`}
                    eventId={event.id}
                    imageUrl={event.imageUrl}
                    pageImageUrl={event.pageImageUrl}
                    cardCrop={event.imageCardCrop}
                    pageCrop={event.imagePageCrop}
                  />
                ) : (
                  <p className={s.muted}>No picture yet.</p>
                )}
                {event.websiteUrl && <PictureFetch eventId={event.id} hasPicture={!!event.imageUrl} />}
                <p className={s.summary}>{event.summary}</p>
                {event.description && <p className={s.description}>{event.description}</p>}
              </Card>
              <Card aria-labelledby="details">
                <CardHeader id="details" eyebrow="Record" title="Details" />
                <DescriptionList
                  items={[
                    {
                      term: "When",
                      detail: `${formatLocalDay(event.startDate)}, ${event.startTime}–${event.endTime}${repeatLabel(event)}`,
                    },
                    { term: "Where", detail: place || "Not set" },
                    { term: "Ages", detail: ageRangeLabel(event.ageMin, event.ageMax) },
                    {
                      term: "Price",
                      // One line per tier, cheapest first.
                      detail: event.priceTiers
                        ? [...event.priceTiers]
                            .sort((a, b) => a.price - b.price)
                            .map((t) => `${t.name}: ${formatPrice(t)}`)
                            .join(" · ")
                        : formatPrice(event),
                    },
                    { term: "Genre", detail: event.genre ? `${genreGroup(event.genre)} › ${event.genre}` : "Not set" },
                    {
                      term: "Places left",
                      detail: event.slotsLeft === undefined ? "Not shown" : String(event.slotsLeft),
                    },
                    { term: "Attendance", detail: event.attendanceNote ?? "Not set" },
                    {
                      term: "What to bring",
                      detail: event.whatToBring.length ? event.whatToBring.join(" · ") : "Not set",
                    },
                    { term: "Safety", detail: event.safetyPoints.length ? event.safetyPoints.join(" · ") : "Not set" },
                    { term: "Arrival", detail: event.arrivalNotes ?? "Not set" },
                    {
                      term: "Website",
                      detail: event.websiteUrl ? <a href={event.websiteUrl}>{event.websiteUrl}</a> : "Not set",
                    },
                    { term: "Page on Bloom", detail: `/events/${event.slug}` },
                    { term: "Submitted by", detail: event.submitterEmail ?? "Not given" },
                    {
                      term: "Found at",
                      detail: event.sourceUrl ? <a href={event.sourceUrl}>{event.sourceUrl}</a> : "—",
                    },
                    { term: "Last updated", detail: formatDateTime(event.updatedAt) },
                  ]}
                />
              </Card>
              <Card aria-labelledby="reports">
                <CardHeader id="reports" eyebrow="From parents" title="Reports" />
                {reports.length === 0 ? (
                  <p className={s.muted}>No one has reported a concern about this event.</p>
                ) : (
                  <ol className={s.reports}>
                    {reports.map((r) => (
                      <li key={r.id} className={s.report}>
                        <p className={s.reportHead}>
                          <Badge tone={r.resolvedAt ? "grey" : "red"}>{r.resolvedAt ? "Resolved" : "Open"}</Badge>
                          <strong>{REPORT_CONCERN_LABELS[r.concern]}</strong>
                          <span className={s.muted}>{formatDateTime(r.createdAt)}</span>
                        </p>
                        <p>{r.details}</p>
                        <p className={s.muted}>
                          {r.email
                            ? `${r.email}${r.mayContact ? " (happy to be contacted)" : " (don’t contact)"}`
                            : "No email given"}
                        </p>
                        {!r.resolvedAt && (
                          <form action={resolveReport.bind(null, event.id, r.id)}>
                            <Button type="submit" variant="secondary" size="sm">
                              Mark resolved
                            </Button>
                          </form>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </Card>
            </>
          }
          side={
            <ReviewPanel
              status={event.status}
              note={event.reviewNote}
              history={history}
              action={reviewEvent.bind(null, event.id)}
              subjectLabel="organiser"
              noteHint="Required when rejecting. Kept with the event."
            />
          }
        />
      </PageBody>
    </>
  );
}
