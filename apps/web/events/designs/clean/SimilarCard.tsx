import Link from "next/link";
import type { EventOccurrence } from "@bloom/core";
import { ageRangeLabel } from "@bloom/core";
import { pastelFor } from "@/events/lib/art";
import { dayOfMonth, timeRange, weekdayShort } from "@/events/lib/dates";
import { priceSummary } from "@/events/lib/format";
import { eventHref } from "@/events/lib/links";
import s from "./similar.module.css";
import t from "./tokens.module.css";

// "Similar events" (event details) and "Still on this week" (event ended).
export function SimilarSection({
  eyebrow,
  title,
  occurrences,
}: {
  eyebrow: string;
  title: string;
  occurrences: EventOccurrence[];
}) {
  if (occurrences.length === 0) return null;
  return (
    <section className={s.section} aria-labelledby="similar-title">
      <p className={t.eyebrow}>{eyebrow}</p>
      <h2 id="similar-title" className={s.title}>
        {title}
      </h2>
      <ul className={s.row}>
        {occurrences.map((o) => (
          <li key={`${o.event.id}-${o.date}`}>
            <SimilarCard occurrence={o} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function SimilarCard({ occurrence }: { occurrence: EventOccurrence }) {
  const { event, date } = occurrence;
  return (
    <Link href={eventHref(occurrence)} className={s.card}>
      <span className={s.tile} style={{ background: pastelFor(event.id) }}>
        <span className={s.tileDay}>{weekdayShort(date).toUpperCase()}</span>
        <span className={s.tileNumber}>{dayOfMonth(date)}</span>
      </span>
      <span className={s.text}>
        <span className={s.time}>{timeRange(event.startTime, event.endTime)}</span>
        <span className={s.name}>{event.title}</span>
        <span className={s.meta}>
          <span>
            {event.online ? "Online" : (event.area ?? event.state)}&nbsp;&nbsp;·&nbsp;&nbsp;
            {ageRangeLabel(event.ageMin, event.ageMax)}
          </span>
          <span className={s.price}>{priceSummary(event)}</span>
        </span>
      </span>
    </Link>
  );
}
