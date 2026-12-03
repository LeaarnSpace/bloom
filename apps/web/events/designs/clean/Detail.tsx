import { EventPicture } from "@/events/components/EventPicture";
import Link from "next/link";
import { ageRangeLabel } from "@bloom/core";
import { EventMap } from "@/events/components/EventMap";
import {
  BookmarkIcon,
  CalendarIcon,
  ExternalIcon,
  PeopleIcon,
  PinIcon,
  ShareIcon,
  TagIcon,
} from "@/events/components/icons";
import { PriceTiers } from "@/events/components/PriceTiers";
import { SaveButton } from "@/events/components/SaveButton";
import { ShareButton } from "@/events/components/ShareButton";
import { pastelFor } from "@/events/lib/art";
import {
  dayOfMonth,
  longDate,
  monthShort,
  shortDate,
  timeRange,
  weekdayLong,
  weekdayShort,
  runLabel,
} from "@/events/lib/dates";
import type { EventPage } from "@/events/lib/event";
import { discount, fullAddress, initials, mapsUrl, price, priceSummary, TYPE_PILLS } from "@/events/lib/format";
import { withBase } from "@/events/lib/paths";
import s from "./detail.module.css";
import { CleanPage } from "./Shell";
import { SimilarSection } from "./SimilarCard";
import t from "./tokens.module.css";

// "Event details" (1514:1952).
export function CleanDetail({ page }: { page: EventPage }) {
  const { event, date, dates } = page;
  const weekly = event.repeats === "weekly";
  const off = discount(event);
  const address = fullAddress(event);
  const path = withBase(`/${event.slug}?date=${date}`);
  const time = timeRange(event.startTime, event.endTime);

  return (
    <CleanPage>
      <nav className={s.crumbs} aria-label="Breadcrumb">
        <div className={`${t.container} ${s.crumbsInner}`}>
          <Link href={withBase("/")} className={s.back}>
            ←&nbsp;&nbsp;Back
          </Link>
          <ol className={s.path}>
            <li>
              <Link href={withBase("/")}>Events</Link>
            </li>
            <li aria-current="page">{event.title}</li>
          </ol>
        </div>
      </nav>

      <div className={s.section}>
        <div className={`${t.container} ${s.columns}`}>
          <article className={s.main} aria-labelledby="event-title">
            <div className={s.cover} style={{ background: pastelFor(event.id) }}>
              <EventPicture event={event} use="page" />
              <p className={s.dateTile}>
                <span className={s.tileDay}>{weekdayShort(date).toUpperCase()}</span>
                <span className={s.tileNumber}>{dayOfMonth(date)}</span>
                <span className={s.tileMonth}>{monthShort(date).toUpperCase()}</span>
              </p>
            </div>

            <p className={s.tags}>
              <span className={t.pill}>{TYPE_PILLS[event.type]}</span>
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
                icon={<CalendarIcon />}
                main={`${longDate(date)}  ·  ${time}`}
                sub={weekly ? `Repeats every ${weekdayLong(date)}` : undefined}
              />
              <Fact
                icon={<PinIcon />}
                main={event.online ? "Online" : address}
                sub={event.online ? "The organiser shares the link" : "Address as provided by the organiser"}
              />
              <Fact icon={<PeopleIcon />} main={ageRangeLabel(event.ageMin, event.ageMax)} sub={event.attendanceNote} />
              <Fact
                icon={<TagIcon />}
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
              <>
                <h2 className={s.heading}>About this {weekly ? "session" : "event"}</h2>
                <p className={s.prose}>{event.description}</p>
              </>
            )}

            {event.whatToBring.length > 0 && (
              <>
                <h2 className={s.heading}>What to bring</h2>
                <ul className={s.bullets}>
                  {event.whatToBring.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            )}

            <h2 className={s.heading}>Upcoming dates</h2>
            <ul className={s.dates}>
              {dates.map((d) => (
                <li key={d} className={s.dateRow}>
                  <span className={s.dateName}>{shortDate(d)}</span>
                  <span className={s.dateTime}>{time}</span>
                  <a href={withBase(`/${event.slug}/calendar?date=${d}`)} className={s.addToCalendar} download>
                    ＋ Add to calendar
                  </a>
                </li>
              ))}
            </ul>

            {!event.online && (
              <>
                <h2 className={s.heading}>Where it happens</h2>
                <div className={s.location}>
                  <EventMap address={address} />
                  <div className={s.address}>
                    <p className={s.addressMain}>{address}</p>
                    <p className={s.addressSub}>Address as provided by the organiser.</p>
                    <a href={mapsUrl(address)} target="_blank" rel="noreferrer" className={s.directions}>
                      Get directions
                      <ExternalIcon aria-hidden />
                    </a>
                  </div>
                </div>
              </>
            )}

            {event.safetyPoints.length > 0 && (
              <>
                <h2 className={s.heading}>Safety and trust</h2>
                <ul className={s.safety}>
                  {event.safetyPoints.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </>
            )}

            <p className={s.report}>
              <span aria-hidden>⚑</span>
              Something not right about this event?
              <Link href={withBase(`/${event.slug}/report`)} className={s.reportLink}>
                Report a concern
              </Link>
            </p>
          </article>

          <aside className={s.sidebar} aria-label="Price and dates">
            <div className={s.rsvp}>
              <div className={s.rsvpHead}>
                <p className={s.rsvpLabel}>{off ? "BLOOM DISCOUNT" : "ENTRY"}</p>
                <div className={s.rsvpActions}>
                  <ShareButton path={path} title={event.title} className={t.iconButton}>
                    <ShareIcon />
                  </ShareButton>
                  <SaveButton id={event.id} title={event.title} className={t.iconButton}>
                    <BookmarkIcon />
                  </SaveButton>
                </div>
              </div>
              {event.priceTiers ? (
                <PriceTiers tiers={event.priceTiers} className={s.tiers} />
              ) : (
                <div className={s.priceRow}>
                  <p className={s.price}>
                    {price(event.price)}
                    {event.price > 0 && <span className={s.unit}>per child</span>}
                  </p>
                  {off && <span className={`${t.pill} ${t.pillDiscount} ${s.offPill}`}>{off.percent}% OFF</span>}
                </div>
              )}
              {off && !event.priceTiers && (
                <p className={s.was}>
                  <s className={s.wasPrice}>{price(event.originalPrice!)}</s>
                  <span className={s.saving}>Save {price(off.saving)}</span>
                </p>
              )}
              <hr className={s.rule} />
              <p className={s.rsvpLabel}>UPCOMING DATES</p>
              <ul className={s.chips}>
                {dates.map((d) => (
                  <li key={d}>
                    <Link
                      href={withBase(`/${event.slug}?date=${d}`)}
                      className={t.chip}
                      aria-current={d === date ? "date" : undefined}
                      scroll={false}
                      replace
                    >
                      {shortDate(d)}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className={s.disclaimer}>
                Bloom lists events for information only. We do not take bookings or payment, so check details with the
                organiser before you go.
              </p>
              {event.websiteUrl && (
                <a href={event.websiteUrl} target="_blank" rel="noreferrer" className={`${t.button} ${s.visit}`}>
                  Visit organiser website
                  <ExternalIcon aria-hidden />
                </a>
              )}
            </div>
          </aside>
        </div>
      </div>

      <div className={s.similar}>
        <div className={t.container}>
          <SimilarSection eyebrow="MORE THIS WEEK" title="Similar events" occurrences={page.similar} />
        </div>
      </div>
    </CleanPage>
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
