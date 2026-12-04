import { EventMap } from "@/events/components/EventMap";
import { EventPicture, hasEventPicture } from "@/events/components/EventPicture";
import Link from "next/link";
import { ageRangeLabel, type EventOccurrence } from "@bloom/core";
import { PriceTiers } from "@/events/components/PriceTiers";
import { SaveButton } from "@/events/components/SaveButton";
import { ShareButton } from "@/events/components/ShareButton";
import { pastelFor } from "@/events/lib/art";
import {
  dayOfMonth,
  longDate,
  monthShort,
  runLabel,
  shortDate,
  timeRange,
  weekdayLong,
  weekdayShort,
} from "@/events/lib/dates";
import type { EventPage } from "@/events/lib/event";
import { discount, fullAddress, initials, mapsUrl, price, priceSummary, TYPE_PILLS } from "@/events/lib/format";
import { eventHref } from "@/events/lib/links";
import { withBase } from "@/events/lib/paths";
import {
  ArrowLeftIcon,
  BookmarkIcon,
  ExternalIcon,
  FactCalendarIcon,
  FactPeopleIcon,
  FactPinIcon,
  FactPriceIcon,
  FlagIcon,
  PictureIcon,
  ShareIcon,
  TickIcon,
} from "./icons";
import { WarmPage } from "./Shell";
import s from "./detail.module.css";
import t from "./tokens.module.css";

// "Bloom What's on Event detail — Desktop" (Figma 1884:43439): clean's layout
// (and words) in warm's look.
export function WarmDetail({ page }: { page: EventPage }) {
  const { event, date, dates, similar } = page;
  const weekly = event.repeats === "weekly";
  const off = discount(event);
  const address = fullAddress(event);
  const path = withBase(`/${event.slug}?date=${date}`);
  const time = timeRange(event.startTime, event.endTime);

  return (
    <WarmPage>
      <nav className={s.crumbs} aria-label="Breadcrumb">
        <div className={`${t.container} ${s.crumbsInner}`}>
          <Link href={withBase("/")} className={s.back}>
            <ArrowLeftIcon />
            Back
          </Link>
          <ol className={s.path}>
            <li>
              <Link href={withBase("/")}>Events</Link>
            </li>
            <li>{longDate(date)}</li>
            <li aria-current="page">{event.title}</li>
          </ol>
        </div>
      </nav>

      <div className={`${t.container} ${s.columns}`}>
        <article className={s.main} aria-labelledby="event-title">
          <div className={s.media} style={{ background: pastelFor(event.id) }}>
            {hasEventPicture(event, "page") ? (
              <EventPicture event={event} use="page" />
            ) : (
              <PictureIcon className={s.mediaPlaceholder} />
            )}
            <p className={s.dateTile}>
              <span className={s.tileSmall}>{weekdayShort(date)}</span>
              <span className={s.tileNumber}>{dayOfMonth(date)}</span>
              <span className={s.tileSmall}>{monthShort(date).toUpperCase()}</span>
            </p>
          </div>

          <div className={s.intro}>
            <p className={s.tags}>
              <span className={s.typePill}>{TYPE_PILLS[event.type]}</span>
              {weekly && <span className={s.every}>Every {weekdayLong(date)}</span>}
              {runLabel(event) && <span className={s.every}>{runLabel(event)}</span>}
            </p>
            <h1 id="event-title" className={s.title}>
              {event.title}
            </h1>
            <p className={s.host}>
              <span className={s.avatar} aria-hidden>
                {initials(event.organiserName)}
              </span>
              Hosted by {event.organiserName}
            </p>

            <ul className={s.facts}>
              <Fact
                icon={<FactCalendarIcon />}
                main={`${longDate(date)}  ·  ${time}`}
                sub={weekly ? `Repeats every ${weekdayLong(date)}` : undefined}
              />
              <Fact
                icon={<FactPinIcon />}
                main={event.online ? "Online" : address}
                sub={event.online ? "The organiser shares the link" : "Address as provided by the organiser"}
              />
              <Fact
                icon={<FactPeopleIcon />}
                main={ageRangeLabel(event.ageMin, event.ageMax)}
                sub={event.attendanceNote}
              />
              <Fact
                icon={<FactPriceIcon />}
                main={
                  event.priceTiers
                    ? priceSummary(event)
                    : event.price === 0
                      ? "Free"
                      : `${price(event.price)} per child`
                }
                sub="Entry fee is set by the organiser. Bloom does not take payment"
              />
            </ul>

            {event.description && (
              <section className={s.about} aria-labelledby="about">
                <h2 id="about" className={s.sectionTitle}>
                  About this {weekly ? "session" : "event"}
                </h2>
                <p className={s.prose}>{event.description}</p>
              </section>
            )}
          </div>

          <AdditionalDetails page={page} />

          <section className={s.block} aria-labelledby="dates">
            <h2 id="dates" className={s.sectionTitle}>
              Upcoming dates
            </h2>
            <ul className={s.dates}>
              {dates.map((d) => (
                <li key={d} className={s.dateRow}>
                  <span className={s.dateDay}>{shortDate(d)}</span>
                  <span className={s.dateTime}>{time}</span>
                </li>
              ))}
            </ul>
          </section>

          {!event.online && (
            <section className={s.box} aria-labelledby="location">
              <h2 id="location" className={s.sectionTitle}>
                Where it happens
              </h2>
              <div className={s.location}>
                <EventMap address={address} />
                <div className={s.locationText}>
                  <p className={s.address}>{address}</p>
                  <p className={s.addressSub}>Address as provided by the organiser.</p>
                  <a href={mapsUrl(address)} target="_blank" rel="noreferrer" className={s.directions}>
                    Get directions
                    <ExternalIcon />
                  </a>
                </div>
              </div>
            </section>
          )}
        </article>

        <aside className={s.side} aria-label="Price and dates">
          <div className={s.priceCard}>
            <div className={s.priceHead}>
              <p className={s.label}>{off && !event.priceTiers ? "BLOOM DISCOUNT" : "ENTRY"}</p>
              <div className={s.actions}>
                <ShareButton path={path} title={event.title} className={s.roundButton}>
                  <ShareIcon />
                </ShareButton>
                <SaveButton id={event.id} title={event.title} className={s.roundButton}>
                  <BookmarkIcon />
                </SaveButton>
              </div>
            </div>
            {event.priceTiers ? (
              <PriceTiers tiers={event.priceTiers} className={s.tiers} />
            ) : (
              <div className={s.priceRow}>
                <div className={s.priceText}>
                  <p className={s.priceNow}>
                    {price(event.price)}
                    {event.price > 0 && <span className={s.unit}>per child</span>}
                  </p>
                  {off && (
                    <p className={s.was}>
                      <s className={s.wasPrice}>{price(event.originalPrice!)}</s>
                      <span>Save {price(off.saving)}</span>
                    </p>
                  )}
                </div>
                {off && <span className={s.offPill}>{off.percent}% OFF</span>}
              </div>
            )}
            <div className={s.sessionDates}>
              <p className={s.label}>UPCOMING DATES</p>
              <ul className={s.chips}>
                {dates.map((d) => (
                  <li key={d}>
                    <Link
                      href={withBase(`/${event.slug}?date=${d}`)}
                      className={s.dateChip}
                      aria-current={d === date ? "date" : undefined}
                      scroll={false}
                      replace
                    >
                      {d === date && <TickIcon />}
                      {shortDate(d)}
                    </Link>
                  </li>
                ))}
              </ul>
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
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <div className={`${t.container} ${s.similarBand}`}>
          <SimilarSection eyebrow="MORE THIS WEEK" title="Similar events" occurrences={similar} />
        </div>
      )}
    </WarmPage>
  );
}

function Fact({ icon, main, sub }: { icon: React.ReactNode; main: string; sub?: string }) {
  return (
    <li className={s.fact}>
      <span className={s.factTile}>{icon}</span>
      <span className={s.factText}>
        <span className={s.factMain}>{main}</span>
        {sub && <span className={s.factSub}>{sub}</span>}
      </span>
    </li>
  );
}

// "Additional details": what to bring, arrival, and safety, with the report
// link always there.
function AdditionalDetails({ page: { event } }: { page: EventPage }) {
  return (
    <section className={s.box} aria-labelledby="details">
      <h2 id="details" className={`${s.sectionTitle} ${s.boxTitle}`}>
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
      <div className={s.detail}>
        {event.safetyPoints.length > 0 && (
          <>
            <h3 className={s.detailTitle}>Safety and trust</h3>
            <ul className={s.safety}>
              {event.safetyPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </>
        )}
        <p className={s.report}>
          <FlagIcon />
          Something not right about this event?
          <Link href={withBase(`/${event.slug}/report`)} className={s.reportLink}>
            Report a concern
          </Link>
        </p>
      </div>
    </section>
  );
}

// "Similar events" and the ended page's "Still on this week": compact cards.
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
    <section className={s.similar} aria-labelledby="similar-title">
      <p className={s.eyebrow}>{eyebrow}</p>
      <h2 id="similar-title" className={s.sectionTitle}>
        {title}
      </h2>
      <ul className={s.similarRow}>
        {occurrences.map((o) => (
          <li key={`${o.event.id}-${o.date}`}>
            <SimilarCard occurrence={o} />
          </li>
        ))}
      </ul>
    </section>
  );
}

// "Event card / Compact".
function SimilarCard({ occurrence }: { occurrence: EventOccurrence }) {
  const { event, date } = occurrence;
  return (
    <Link href={eventHref(occurrence)} prefetch={false} className={s.similarCard}>
      <span className={s.similarTile}>
        <span className={s.tileSmall}>{weekdayShort(date).toUpperCase()}</span>
        <span className={s.similarDay}>{dayOfMonth(date)}</span>
      </span>
      <span className={s.similarText}>
        <span className={s.similarTime}>{timeRange(event.startTime, event.endTime)}</span>
        <span className={s.similarName}>{event.title}</span>
        <span className={s.similarMeta}>
          <span>
            {event.online ? "Online" : (event.area ?? event.state)}&nbsp;&nbsp;·&nbsp;&nbsp;
            {ageRangeLabel(event.ageMin, event.ageMax)}
          </span>
          <span className={s.similarPrice}>{priceSummary(event)}</span>
        </span>
      </span>
    </Link>
  );
}
