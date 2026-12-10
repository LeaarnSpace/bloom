import Link from "next/link";
import { ChosenDateText, ChosenDateTile, DateChips, ShareChosenDate } from "@/events/components/ChosenDate";
import { EventMap } from "@/events/components/EventMap";
import { EventPicture, hasEventPicture } from "@/events/components/EventPicture";
import { EventFacts } from "@/events/components/Fact";
import {
  BookmarkIcon,
  CalendarIcon,
  ExternalIcon,
  ImagePlaceholderIcon,
  PeopleIcon,
  PinIcon,
  ShareIcon,
  TagIcon,
} from "@/events/components/icons";
import { PriceTiers } from "@/events/components/PriceTiers";
import { SaveButton } from "@/events/components/SaveButton";
import { pastelFor } from "@/events/lib/art";
import { eventDetailModel, type EventDetailModel } from "@/events/lib/detail";
import { shortDate } from "@/events/lib/dates";
import type { EventPage } from "@/events/lib/event";
import s from "./detail.module.css";
import { CleanPage } from "./Shell";
import { SimilarSection } from "./Similar";
import t from "./tokens.module.css";

// "Event details" (1514:1952; phones 2974:47931).
export function CleanDetail({ page }: { page: EventPage }) {
  const { event, dates } = page;
  const m = eventDetailModel(event);
  const choice = { dates, today: page.today };

  return (
    <CleanPage>
      <nav className={s.crumbs} aria-label="Breadcrumb">
        <div className={`${t.container} ${s.crumbsInner}`}>
          <Link href={m.backHref} className={s.back}>
            ←&nbsp;&nbsp;Back<span className={s.backMore}> to events</span>
          </Link>
          <ol className={s.path}>
            <li>
              <Link href={m.backHref}>Events</Link>
            </li>
            <li aria-current="page">{event.title}</li>
          </ol>
        </div>
      </nav>

      {/* Picture and title, then the price card, then the rest: side by side
          on wide screens (the card in its own column), stacked on phones. */}
      <article className={`${t.container} ${s.columns}`} aria-labelledby="event-title">
        <div className={s.head}>
          <div className={s.cover} style={{ background: pastelFor(event.id) }}>
            {hasEventPicture(event, "page") ? (
              <EventPicture event={event} use="page" />
            ) : (
              <ImagePlaceholderIcon className={s.coverPlaceholder} />
            )}
            <ChosenDateTile
              choice={choice}
              classes={{ root: s.dateTile, day: s.tileDay, number: s.tileNumber, month: s.tileMonth }}
            />
          </div>

          <p className={s.tags}>
            <span className={`${t.pill} ${s.frequencyPill}`}>{m.frequencyPill}</span>
            {m.weekly && (
              <span className={s.every}>
                <ChosenDateText choice={choice} format="every" />
              </span>
            )}
            {m.runs && <span className={s.every}>{m.runs}</span>}
          </p>
          <h1 id="event-title" className={s.title}>
            {event.title}
          </h1>
          <p className={s.host}>
            <span className={s.avatar} aria-hidden>
              {m.initials}
            </span>
            Hosted by {event.organiserName}
          </p>
        </div>

        <aside className={s.sidebar} aria-label="Price and dates">
          <div className={s.rsvp}>
            <div className={s.rsvpHead}>
              <p className={s.rsvpLabel}>{m.priceBox.label}</p>
              <div className={s.rsvpActions}>
                <ShareChosenDate slug={event.slug} choice={choice} title={event.title} className={t.iconButton}>
                  <ShareIcon />
                </ShareChosenDate>
                <SaveButton id={event.id} title={event.title} className={t.iconButton}>
                  <BookmarkIcon />
                </SaveButton>
              </div>
            </div>
            {event.priceTiers ? (
              <PriceTiers tiers={event.priceTiers} className={s.tiers} />
            ) : (
              <PriceBox box={m.priceBox} />
            )}
            <hr className={s.rule} />
            <p className={s.rsvpLabel}>UPCOMING DATES</p>
            <DateChips
              slug={event.slug}
              choice={choice}
              className={s.chips}
              chipClassName={t.chip}
              mark={
                <span className={s.tick} aria-hidden>
                  ✓
                </span>
              }
            />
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

        <div className={s.body}>
          <EventFacts
            model={m}
            choice={choice}
            attendanceNote={event.attendanceNote}
            icons={FACT_ICONS}
            className={s.facts}
            classes={FACT}
          />

          {event.description && (
            <>
              <h2 className={s.heading}>About this {m.kind}</h2>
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
                <span className={s.dateTime}>{m.time}</span>
              </li>
            ))}
          </ul>

          {!event.online && (
            <>
              <h2 className={s.heading}>Where it happens</h2>
              <div className={s.location}>
                <EventMap address={m.address} />
                <div className={s.address}>
                  <p className={s.addressMain}>{m.address}</p>
                  <p className={s.addressSub}>Address as provided by the organiser.</p>
                  <a href={m.directions} target="_blank" rel="noreferrer" className={s.directions}>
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
            <Link href={m.reportHref} className={s.reportLink}>
              Report a concern
            </Link>
          </p>
        </div>
      </article>

      <div className={s.similar}>
        <div className={t.container}>
          <SimilarSection eyebrow="MORE THIS WEEK" title="Similar events" occurrences={page.similar} />
        </div>
      </div>
    </CleanPage>
  );
}

const FACT = {
  root: s.fact,
  tile: s.factTile,
  text: s.factText,
  label: s.factLabel,
  main: s.factMain,
  sub: s.factSub,
};
const FACT_ICONS = { when: <CalendarIcon />, where: <PinIcon />, ages: <PeopleIcon />, price: <TagIcon /> };

function PriceBox({ box }: { box: EventDetailModel["priceBox"] }) {
  return (
    <>
      <div className={s.priceRow}>
        <p className={s.price}>
          {box.amount}
          {box.per && <span className={s.unit}>{box.per}</span>}
        </p>
        {box.discount && (
          <span className={`${t.pill} ${t.pillDiscount} ${s.offPill}`}>{box.discount.percent}% OFF</span>
        )}
      </div>
      {box.discount && (
        <p className={s.was}>
          <s className={s.wasPrice}>{box.discount.was}</s>
          <span className={s.saving}>{box.discount.saving}</span>
        </p>
      )}
    </>
  );
}
