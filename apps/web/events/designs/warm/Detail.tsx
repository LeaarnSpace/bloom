import Link from "next/link";
import { ChosenDateText, ChosenDateTile, DateChips, ShareChosenDate } from "@/events/components/ChosenDate";
import { EventMap } from "@/events/components/EventMap";
import { EventPicture, hasEventPicture } from "@/events/components/EventPicture";
import { EventFacts } from "@/events/components/Fact";
import { PriceTiers } from "@/events/components/PriceTiers";
import { SaveButton } from "@/events/components/SaveButton";
import { SimilarSection as Similar } from "@/events/components/SimilarSection";
import { pastelFor } from "@/events/lib/art";
import type { CardOccurrence } from "@/events/lib/card-event";
import { shortDate } from "@/events/lib/dates";
import { toCardEvent } from "@/events/lib/card-event";
import { eventDetailModel, type EventDetailModel } from "@/events/lib/detail";
import type { EventPage } from "@/events/lib/event";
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

// "Bloom What's on Event detail — Desktop" (Figma 1884:43439; phones 2931:45180):
// clean's layout (and words) in warm's look.
export function WarmDetail({ page }: { page: EventPage }) {
  const { event, dates, similar } = page;
  const m = eventDetailModel(event);
  const choice = { dates, today: page.today };

  return (
    <WarmPage>
      <nav className={s.crumbs} aria-label="Breadcrumb">
        <div className={`${t.container} ${s.crumbsInner}`}>
          <Link href={m.backHref} className={s.back}>
            <ArrowLeftIcon />
            <span>
              Back<span className={s.backMore}> to events</span>
            </span>
          </Link>
          <ol className={s.path}>
            <li>
              <Link href={m.backHref}>Events</Link>
            </li>
            <li>
              <ChosenDateText choice={choice} format="long" />
            </li>
            <li aria-current="page">{event.title}</li>
          </ol>
        </div>
      </nav>

      {/* Picture and title, then the price card, then the rest: side by side
          on wide screens (the card in its own column), stacked on phones. */}
      <article className={`${t.container} ${s.columns}`} aria-labelledby="event-title">
        <div className={s.head}>
          <div className={s.media} style={{ background: pastelFor(event.id) }}>
            {hasEventPicture(event, "page") ? (
              <EventPicture event={event} use="page" />
            ) : (
              <PictureIcon className={s.mediaPlaceholder} />
            )}
            <ChosenDateTile
              choice={choice}
              classes={{
                root: s.dateTile,
                day: s.tileSmall,
                number: s.tileNumber,
                month: `${s.tileSmall} ${s.tileMonth}`,
              }}
              upperDay={false}
            />
          </div>

          <div className={s.intro}>
            <p className={s.tags}>
              <span className={s.frequencyPill}>{m.frequencyPill}</span>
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
        </div>

        <aside className={s.side} aria-label="Price and dates">
          <div className={s.priceCard}>
            <div className={s.priceHead}>
              <p className={s.label}>{m.priceBox.label}</p>
              <div className={s.actions}>
                <ShareChosenDate event={toCardEvent(event)} choice={choice} className={s.roundButton}>
                  <ShareIcon />
                </ShareChosenDate>
                <SaveButton id={event.id} title={event.title} className={s.roundButton}>
                  <BookmarkIcon />
                </SaveButton>
              </div>
            </div>
            {event.priceTiers ? (
              <PriceTiers tiers={event.priceTiers} className={s.tiers} />
            ) : (
              <PriceBox box={m.priceBox} />
            )}
            <div className={s.sessionDates}>
              <p className={`${s.label} ${s.datesLabel}`}>UPCOMING DATES</p>
              <DateChips
                slug={event.slug}
                choice={choice}
                className={s.chips}
                chipClassName={s.dateChip}
                mark={<TickIcon />}
              />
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

        <div className={s.body}>
          <div className={s.intro}>
            <EventFacts
              model={m}
              choice={choice}
              attendanceNote={event.attendanceNote}
              icons={FACT_ICONS}
              className={s.facts}
              classes={FACT}
            />

            {event.description && (
              <section className={s.about} aria-labelledby="about">
                <h2 id="about" className={s.sectionTitle}>
                  About this {m.kind}
                </h2>
                <p className={s.prose}>{event.description}</p>
              </section>
            )}
          </div>

          <AdditionalDetails event={page.event} reportHref={m.reportHref} />

          <section className={s.block} aria-labelledby="dates">
            <h2 id="dates" className={s.sectionTitle}>
              Upcoming dates
            </h2>
            <ul className={s.dates}>
              {dates.map((d) => (
                <li key={d} className={s.dateRow}>
                  <span className={s.dateDay}>{shortDate(d)}</span>
                  <span className={s.dateTime}>{m.time}</span>
                </li>
              ))}
            </ul>
          </section>

          {!event.online && (
            <section className={`${s.box} ${s.where}`} aria-labelledby="location">
              <h2 id="location" className={s.sectionTitle}>
                Where it happens
              </h2>
              <div className={s.location}>
                <EventMap address={m.address} className={s.map} />
                <div className={s.locationText}>
                  <p className={s.address}>{m.address}</p>
                  <p className={s.addressSub}>Address as provided by the organiser.</p>
                  <a href={m.directions} target="_blank" rel="noreferrer" className={s.directions}>
                    Get directions
                    <ExternalIcon />
                  </a>
                </div>
              </div>
            </section>
          )}
        </div>
      </article>

      {similar.length > 0 && (
        <div className={`${t.container} ${s.similarBand}`}>
          <SimilarSection eyebrow="MORE THIS WEEK" title="Similar events" occurrences={similar} />
        </div>
      )}
    </WarmPage>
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
const FACT_ICONS = {
  when: <FactCalendarIcon />,
  where: <FactPinIcon />,
  ages: <FactPeopleIcon />,
  price: <FactPriceIcon />,
};

function PriceBox({ box }: { box: EventDetailModel["priceBox"] }) {
  return (
    <div className={s.priceRow}>
      <div className={s.priceText}>
        <p className={s.priceNow}>
          {box.amount}
          {box.per && <span className={s.unit}>{box.per}</span>}
        </p>
        {box.discount && (
          <p className={s.was}>
            <s className={s.wasPrice}>{box.discount.was}</s>
            <span>{box.discount.saving}</span>
          </p>
        )}
      </div>
      {box.discount && <span className={s.offPill}>{box.discount.percent}% OFF</span>}
    </div>
  );
}

// "Additional details": what to bring, arrival, and safety, with the report
// link always there.
function AdditionalDetails({ event, reportHref }: { event: EventPage["event"]; reportHref: string }) {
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
          <Link href={reportHref} className={s.reportLink}>
            Report a concern
          </Link>
        </p>
      </div>
    </section>
  );
}

const SIMILAR = {
  section: s.similar,
  eyebrow: s.eyebrow,
  title: `${s.sectionTitle} ${s.similarTitle}`,
  row: s.similarRow,
  card: s.similarCard,
  tile: s.similarTile,
  tileDay: s.similarTileDay,
  tileNumber: s.similarDay,
  text: s.similarText,
  time: s.similarTime,
  name: s.similarName,
  meta: s.similarMeta,
  price: s.similarPrice,
};

// "Similar events" and the ended page's "Still on this week", in warm's look.
export function SimilarSection(props: { eyebrow: string; title: string; occurrences: CardOccurrence[] }) {
  return <Similar {...props} classes={SIMILAR} />;
}
