import Link from "next/link";
import { ageRangeLabel } from "@bloom/core";
import { pastelFor } from "@/events/lib/art";
import type { CardOccurrence } from "@/events/lib/card-event";
import { dayOfMonth, timeRange, weekdayShort } from "@/events/lib/dates";
import { priceSummary } from "@/events/lib/format";
import { eventHref } from "@/events/lib/links";

export interface SimilarClasses {
  section?: string;
  eyebrow?: string;
  title?: string;
  row?: string;
  card?: string;
  tile?: string;
  tileDay?: string;
  tileNumber?: string;
  text?: string;
  time?: string;
  name?: string;
  meta?: string;
  price?: string;
}

// "Similar events" (event page) and "Still on this week" (ended page) in both
// designs: a heading over a row of compact cards (date tile, time, title,
// place · ages, price). Each design supplies its look.
export function SimilarSection({
  eyebrow,
  title,
  occurrences,
  classes,
  pastelTiles = false,
}: {
  eyebrow: string;
  title: string;
  occurrences: CardOccurrence[];
  classes: SimilarClasses;
  /** Colour each date tile with the event's pastel (clean). */
  pastelTiles?: boolean;
}) {
  if (occurrences.length === 0) return null;
  return (
    <section className={classes.section} aria-labelledby="similar-title">
      <p className={classes.eyebrow}>{eyebrow}</p>
      <h2 id="similar-title" className={classes.title}>
        {title}
      </h2>
      <ul className={classes.row}>
        {occurrences.map((occurrence) => {
          const { event, date } = occurrence;
          return (
            <li key={`${event.id}-${date}`}>
              <Link href={eventHref(occurrence)} prefetch={false} className={classes.card}>
                <span className={classes.tile} style={pastelTiles ? { background: pastelFor(event.id) } : undefined}>
                  <span className={classes.tileDay}>{weekdayShort(date).toUpperCase()}</span>
                  <span className={classes.tileNumber}>{dayOfMonth(date)}</span>
                </span>
                <span className={classes.text}>
                  <span className={classes.time}>{timeRange(event.startTime, event.endTime)}</span>
                  <span className={classes.name}>{event.title}</span>
                  <span className={classes.meta}>
                    <span>
                      {event.online ? "Online" : (event.area ?? event.state)}&nbsp;&nbsp;·&nbsp;&nbsp;
                      {ageRangeLabel(event.ageMin, event.ageMax)}
                    </span>
                    <span className={classes.price}>{priceSummary(event)}</span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
