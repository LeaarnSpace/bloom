import { EventPicture } from "@/events/components/EventPicture";
import Link from "next/link";
import { ageRangeLabel } from "@bloom/core";
import type { CardOccurrence } from "@/events/lib/card-event";
import { BookmarkIcon, ImagePlaceholderIcon, ShareIcon } from "@/site/components/icons";
import { SaveButton } from "@/site/components/SaveButton";
import { ShareButton } from "@/events/components/ShareButton";
import { pastelFor } from "@/site/lib/art";
import { dayOfMonth, runLabel, timeRange, weekdayShort } from "@/events/lib/dates";
import { discount, placeLabel, priceSummary, frequencyPill } from "@/events/lib/format";
import { eventHref } from "@/events/lib/links";
import s from "./card.module.css";
import t from "@/site/designs/clean/tokens.module.css";

// One event on one day: "Event — …" (190 high) and "Spotlight — …" (210 high).
// Phones stack the same parts (1905:33154).
export function EventCard({ occurrence, spotlight = false }: { occurrence: CardOccurrence; spotlight?: boolean }) {
  const { event, date } = occurrence;
  const href = eventHref(occurrence);
  const titleId = `event-${event.id}-${date}${spotlight ? "-spotlight" : ""}`;
  const runs = runLabel(event);
  const when = (
    <>
      {runs && (
        <>
          {runs}
          <br />
        </>
      )}
      {timeRange(event.startTime, event.endTime)}
    </>
  );
  return (
    <article className={spotlight ? `${s.card} ${s.spotlight}` : s.card} aria-labelledby={titleId}>
      <div className={s.art} style={{ "--art": pastelFor(event.id) } as React.CSSProperties}>
        {event.imageUrl ? (
          <EventPicture event={event} use="card" className={s.image} />
        ) : (
          <ImagePlaceholderIcon className={s.placeholder} />
        )}
        <p className={s.dateTile}>
          <span className={s.dateDay}>{weekdayShort(date).toUpperCase()}</span>
          <span className={s.dateNumber}>{dayOfMonth(date)}</span>
        </p>
      </div>

      <div className={s.body}>
        <p className={s.tags}>
          {spotlight ? (
            <span className={`${t.pill} ${t.pillSpotlight}`}>★&nbsp;&nbsp;Spotlight</span>
          ) : (
            <>
              <span className={t.pill}>{frequencyPill(event)}</span>
              {discount(event) && <span className={`${t.pill} ${t.pillDiscount}`}>Bloom Discount</span>}
              <span className={s.organiser}>By {event.organiserName}</span>
            </>
          )}
        </p>
        <h3 id={titleId} className={s.title}>
          <Link href={href} prefetch={false} className={s.titleLink}>
            {event.title}
          </Link>
        </h3>
        <p className={s.summary}>{event.summary}</p>
        <dl className={s.facts}>
          <Fact label="WHEN">{when}</Fact>
          <Fact label="WHERE">{placeLabel(event)}</Fact>
          <Fact label="AGE BAND">{ageRangeLabel(event.ageMin, event.ageMax)}</Fact>
          <Fact label="PRICE">{priceSummary(event)}</Fact>
        </dl>
      </div>

      <div className={s.actions}>
        <div className={s.iconRow}>
          <ShareButton event={event} date={date} className={t.iconButton}>
            <ShareIcon />
          </ShareButton>
          <SaveButton id={event.id} title={event.title} className={t.iconButton}>
            <BookmarkIcon />
          </SaveButton>
        </div>
        <Link href={href} prefetch={false} className={`${t.button} ${s.view}`} tabIndex={-1} aria-hidden>
          View details
        </Link>
      </div>
    </article>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={s.fact}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
