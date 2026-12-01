import { EventPicture } from "@/events/components/EventPicture";
import Image from "next/image";
import Link from "next/link";
import { ageRangeLabel, categoryShortName, type EventOccurrence } from "@bloom/core";
import { SaveButton } from "@/events/components/SaveButton";
import { ShareButton } from "@/events/components/ShareButton";
import { pastelFor } from "@/events/lib/art";
import { runLabel, shortDate, timeRange } from "@/events/lib/dates";
import type { EventPage } from "@/events/lib/event";
import { discount, fullAddress, initials, mapsUrl, price } from "@/events/lib/format";
import { withBase } from "@/events/lib/paths";
import { EventCard } from "./EventCard";
import { ArrowLeftIcon, BookmarkIcon, ExternalIcon, FlagIcon, PictureIcon, PinIcon, ShareIcon } from "./icons";
import { WarmPage } from "./Shell";
import map from "./images/map.png";
import s from "./detail.module.css";
import t from "./tokens.module.css";

// "Bloom What's on Activity detail — Desktop" (Figma 1884:43439).
export function WarmDetail({ page }: { page: EventPage }) {
  const { event, date, dates, similar } = page;
  const off = discount(event);
  const address = fullAddress(event);
  const path = withBase(`/${event.slug}?date=${date}`);
  const pills = [
    runLabel(event),
    `Ages: ${ageRangeLabel(event.ageMin, event.ageMax).replace(" years", "")}`,
    event.category && `Category: ${categoryShortName(event.category)}`,
    event.language && `Language: ${event.language}`,
  ].filter(Boolean) as string[];

  return (
    <WarmPage>
      <div className={`${t.container} ${s.page}`}>
        <Link href={withBase("/")} className={s.back}>
          <ArrowLeftIcon />
          Back
        </Link>

        <div className={s.titleRow}>
          <div className={s.titleBlock}>
            <h1 className={s.title}>{event.title}</h1>
            <p className={s.by}>
              Hosted by
              <span className={s.organiser}>
                <span className={s.avatar} style={{ background: pastelFor(event.organiserName) }} aria-hidden>
                  {initials(event.organiserName).slice(0, 1)}
                </span>
                {event.organiserName}
              </span>
            </p>
          </div>
          <div className={s.actions}>
            <ShareButton path={path} title={event.title} className={s.roundButton}>
              <ShareIcon />
            </ShareButton>
            <SaveButton id={event.id} title={event.title} className={s.roundButton}>
              <BookmarkIcon />
            </SaveButton>
          </div>
        </div>

        <div className={s.columns}>
          <article className={s.main} aria-label="About this event">
            <div className={s.media} style={{ background: pastelFor(event.id) }}>
              {event.imageUrl ? (
                <EventPicture event={{ ...event, imageUrl: event.imageUrl }} use="page" />
              ) : (
                <PictureIcon className={s.mediaPlaceholder} />
              )}
            </div>

            {pills.length > 0 && (
              <ul className={s.pills} aria-label="At a glance">
                {pills.map((pill) => (
                  <li key={pill} className={s.pill}>
                    {pill}
                  </li>
                ))}
              </ul>
            )}

            <section className={s.overview} aria-labelledby="overview">
              <h2 id="overview" className={s.overviewTitle}>
                About this {event.repeats === "weekly" ? "session" : "event"}
              </h2>
              <p className={s.overviewText}>{event.description ?? event.summary}</p>
            </section>

            <section className={s.sessions} aria-labelledby="sessions">
              <h2 id="sessions" className={s.sectionTitle}>
                Upcoming dates
              </h2>
              <ul className={s.dates}>
                {dates.map((d) => (
                  <li key={d}>
                    <Link
                      href={withBase(`/${event.slug}?date=${d}`)}
                      scroll={false}
                      replace
                      className={s.dateRow}
                      aria-current={d === date ? "date" : undefined}
                    >
                      <span className={s.dateDay}>{shortDate(d)}</span>
                      <span className={s.dateTime}>{timeRange(event.startTime, event.endTime)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <AdditionalDetails page={page} />
          </article>

          <aside className={s.side}>
            <section className={s.card} aria-labelledby="location">
              <h2 id="location" className={s.cardLabel}>
                <PinIcon />
                Where it happens
              </h2>
              <p className={s.address}>{event.online ? "Online" : address}</p>
              {!event.online && (
                <>
                  <a href={mapsUrl(address)} target="_blank" rel="noreferrer" className={s.directions}>
                    Get directions
                    <ExternalIcon />
                  </a>
                  {/* A picture of a map until a maps provider is chosen; opens the address in Google Maps. */}
                  <a
                    href={mapsUrl(address)}
                    target="_blank"
                    rel="noreferrer"
                    className={s.map}
                    aria-label={`Open ${address} in Google Maps`}
                  >
                    <Image src={map} alt="" sizes="19.375rem" className={s.mapImage} loading="eager" />
                  </a>
                </>
              )}
            </section>

            <section className={`${s.card} ${s.priceCard}`} aria-labelledby="price">
              <h2 id="price" className={s.priceTitle}>
                {off ? "Bloom discount" : "Entry"}
              </h2>
              <div className={s.priceBlock}>
                <p className={s.priceNow}>
                  {price(event.price)}
                  {event.price > 0 && " per child"}
                </p>
                {off && (
                  <p className={t.priceWas}>
                    <s>{price(event.originalPrice!)}</s>
                    <span className={t.discount}>{off.percent}% OFF</span>
                  </p>
                )}
              </div>
              <p className={s.disclaimer}>
                Bloom lists events for information only. We do not take bookings or payment, so check details with the
                organiser before you go.
              </p>
              {event.websiteUrl && (
                <a href={event.websiteUrl} target="_blank" rel="noreferrer" className={`${t.button} ${s.visit}`}>
                  Visit organiser website
                  <ExternalIcon />
                </a>
              )}
              <Link href={withBase(`/${event.slug}/report`)} className={s.report}>
                <FlagIcon />
                Report a concern
              </Link>
            </section>
          </aside>
        </div>

        <AlsoLike occurrences={similar} />
      </div>
    </WarmPage>
  );
}

// "Additional details": only the parts the organiser filled in.
function AdditionalDetails({ page: { event } }: { page: EventPage }) {
  const notes = [event.attendanceNote, ...event.safetyPoints].filter(Boolean) as string[];
  if (!event.whatToBring.length && !event.arrivalNotes && !notes.length) return null;
  return (
    <section className={s.details} aria-labelledby="details">
      <h2 id="details" className={s.detailsTitle}>
        Additional details
      </h2>
      {event.whatToBring.length > 0 && (
        <div className={s.detail}>
          <h3 className={s.detailTitle}>What to bring</h3>
          <ul className={s.bullets}>
            {event.whatToBring.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
      {event.arrivalNotes && (
        <div className={s.detail}>
          <h3 className={s.detailTitle}>Arrival &amp; class flow</h3>
          <p>{event.arrivalNotes}</p>
        </div>
      )}
      {notes.length > 0 && (
        <div className={s.detail}>
          <h3 className={s.detailTitle}>Notes</h3>
          <p>{notes.join(" ")}</p>
        </div>
      )}
    </section>
  );
}

export function AlsoLike({
  occurrences,
  title = "Similar events",
}: {
  occurrences: EventOccurrence[];
  title?: string;
}) {
  if (occurrences.length === 0) return null;
  return (
    <section className={s.alsoLike} aria-labelledby="also-like">
      <h2 id="also-like" className={s.sectionTitle}>
        {title}
      </h2>
      <div className={s.alsoLikeCards}>
        {occurrences.map((o) => (
          <EventCard key={`${o.event.id}-${o.date}`} occurrence={o} variant="compact" />
        ))}
      </div>
    </section>
  );
}
