import { EventPicture } from "@/events/components/EventPicture";
import Link from "next/link";
import { ageRangeLabel } from "@bloom/core";
import type { CardOccurrence } from "@/events/lib/card-event";
import { SaveButton } from "@/site/components/SaveButton";
import { ShareButton } from "@/events/components/ShareButton";
import { dayOfMonth, runLabel, timeRange, weekdayShort } from "@/events/lib/dates";
import { discount, placeLabel, priceSummary, frequencyPill } from "@/events/lib/format";
import { eventHref } from "@/events/lib/links";
import { ExportIcon, HeartIcon, PictureIcon } from "@/site/designs/warm/icons";
import s from "./card.module.css";
import t from "@/site/designs/warm/tokens.module.css";

type Variant = "regular" | "hot";

// "Event card" (Figma 1884:41399): picture with the date; tags, title, summary
// and the facts row; save / share and "View details" on the right (clean's
// card, in warm's look). "hot" is the yellow 🔥Hot card.
export function EventCard({ occurrence, variant = "regular" }: { occurrence: CardOccurrence; variant?: Variant }) {
  const { event, date } = occurrence;
  const href = eventHref(occurrence);
  const titleId = `warm-event-${event.id}-${date}-${variant}`;
  const off = discount(event);
  return (
    <article className={s.card} data-variant={variant} aria-labelledby={titleId}>
      <div className={s.thumb}>
        {event.imageUrl ? <EventPicture event={event} use="card" /> : <PictureIcon className={s.picture} />}
        <p className={s.dateTile}>
          <span className={s.month}>{weekdayShort(date).toUpperCase()}</span>
          <span className={s.day}>{dayOfMonth(date)}</span>
        </p>
      </div>

      <div className={s.body}>
        {/* Clean's tags, in the same order (Figma 1884:41399). */}
        <p className={s.tags}>
          {variant === "hot" ? (
            <span className={`${s.pill} ${s.pillSpotlight}`}>★&nbsp;&nbsp;Spotlight</span>
          ) : (
            <span className={s.pill}>{frequencyPill(event)}</span>
          )}
          {off && <span className={`${s.pill} ${s.pillDiscount}`}>Bloom Discount</span>}
          <span className={s.organiser}>By {event.organiserName}</span>
        </p>
        <h3 id={titleId} className={s.title}>
          <Link href={href} prefetch={false} className={s.titleLink}>
            {event.title}
          </Link>
        </h3>
        <p className={s.summary}>{event.summary}</p>
        <dl className={s.facts}>
          <Fact label="WHEN">
            {runLabel(event) && (
              <>
                {runLabel(event)}
                <br />
              </>
            )}
            {timeRange(event.startTime, event.endTime)}
          </Fact>
          <Fact label="WHERE">{placeLabel(event)}</Fact>
          <Fact label="AGE BAND">{ageRangeLabel(event.ageMin, event.ageMax)}</Fact>
          <Fact label="PRICE">{priceSummary(event)}</Fact>
        </dl>
      </div>

      <div className={s.side}>
        <div className={s.icons}>
          <SaveButton id={event.id} title={event.title} className={t.iconButton}>
            <HeartIcon />
          </SaveButton>
          <ShareButton event={event} date={date} className={t.iconButton}>
            <ExportIcon />
          </ShareButton>
        </div>
        <Link href={href} prefetch={false} className={`${t.button} ${s.view}`} aria-hidden tabIndex={-1}>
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
