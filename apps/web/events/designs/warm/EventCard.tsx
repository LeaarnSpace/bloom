import Link from "next/link";
import type { BloomEvent, EventOccurrence } from "@bloom/core";
import { SaveButton } from "@/events/components/SaveButton";
import { ShareButton } from "@/events/components/ShareButton";
import { dayOfMonth, monthShort } from "@/events/lib/dates";
import { discount, price } from "@/events/lib/format";
import { eventHref } from "@/events/lib/links";
import { ArrowRightIcon, ExportIcon, HeartIcon, PictureIcon } from "./icons";
import s from "./card.module.css";
import t from "./tokens.module.css";

type Variant = "regular" | "hot" | "compact";

// "Event card" (Figma 1884:39347): picture with the date, details, and save /
// share / slots / link on the right. "hot" is the yellow 🔥Hot card; "compact"
// is the narrower card under "You may also like" (no picture).
export function EventCard({ occurrence, variant = "regular" }: { occurrence: EventOccurrence; variant?: Variant }) {
  const { event, date } = occurrence;
  const href = eventHref(occurrence);
  const titleId = `warm-event-${event.id}-${date}-${variant}`;
  const off = discount(event);
  return (
    <article className={s.card} data-variant={variant} aria-labelledby={titleId}>
      {variant !== "compact" && (
        <div className={s.thumb}>
          {event.imageUrl ? (
            // Organiser pictures come from any host, so no next/image optimisation.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.imageUrl} alt="" className={s.image} loading="lazy" />
          ) : (
            <PictureIcon className={s.picture} />
          )}
          <p className={s.dateTile}>
            <span className={s.month}>{monthShort(date).toUpperCase()}</span>
            <span className={s.day}>{dayOfMonth(date)}</span>
          </p>
        </div>
      )}

      <div className={s.body}>
        <div className={s.heading}>
          <h3 id={titleId} className={s.title}>
            <Link href={href} prefetch={false} className={s.titleLink}>
              {event.title}
            </Link>
          </h3>
          <p className={s.organiser}>by {event.organiserName}</p>
        </div>
        <p className={s.venue}>{venueLine(event)}</p>
        <p className={s.summary}>{event.summary}</p>
        <div className={s.price}>
          <p className={t.priceNow}>{price(event.price)}</p>
          {off && (
            <p className={t.priceWas}>
              <s>{price(event.originalPrice!)}</s>
              <span className={t.discount}>-{off.percent}%</span>
            </p>
          )}
        </div>
      </div>

      <div className={s.side}>
        <div className={s.icons}>
          <SaveButton id={event.id} title={event.title} className={t.iconButton}>
            <HeartIcon />
          </SaveButton>
          <ShareButton path={href} title={event.title} className={t.iconButton}>
            <ExportIcon />
          </ShareButton>
        </div>
        <div className={s.cta}>
          {event.slotsLeft !== undefined && <p className={s.slots}>{slotsLabel(event.slotsLeft)}</p>}
          <Link href={href} prefetch={false} className={t.textLink} aria-hidden tabIndex={-1}>
            {variant === "hot" || variant === "compact" ? "Learn more" : "View event"}
            <ArrowRightIcon />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** "Yaba College of Technology, Yaba", or "Online". */
function venueLine(event: BloomEvent): string {
  if (event.online) return "Online";
  return [event.venueName, event.area ?? event.state].filter(Boolean).join(", ");
}

const slotsLabel = (n: number) => (n === 0 ? "Fully booked" : `${n} ${n === 1 ? "slot" : "slots"} left`);
