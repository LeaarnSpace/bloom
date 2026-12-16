import Link from "next/link";
import { categoryBySlug } from "@bloom/core";
import { routes } from "@bloom/design-kit";
import { ActivityPicture } from "@/activities/components/ActivityPicture";
import { ShareActivity } from "@/activities/components/ShareActivity";
import { ACTIVITIES_COPY } from "@/activities/lib/copy";
import type { ActivityPage } from "@/activities/lib/detail";
import { activityFacts, basisText, DETAIL_COPY } from "@/activities/lib/detail-copy";
import { providerHref } from "@/activities/lib/paths";
import { Crumbs } from "@/events/components/Crumbs";
import { EventMap } from "@/events/components/EventMap";
import { BookmarkIcon, ShareIcon } from "@/events/components/icons";
import { SaveButton } from "@/events/components/SaveButton";
import { CleanPage } from "@/events/designs/clean/Shell";
import t from "@/events/designs/clean/tokens.module.css";
import { cx } from "@/events/lib/cx";
import { ActivityGrid } from "./ActivityCard";
import { ContactButtons } from "./Contact";
import { Avatar, Checks, Place, Rating, Report, Verified } from "./parts";
import b from "./activities.module.css";
import s from "./detail.module.css";

// "Activity detail" (434:5516), set out as an event's page: title and picture,
// then the price card, then the rest; side by side on wide screens.
export function CleanActivity({ page }: { page: ActivityPage }) {
  const { card, provider } = page;
  const category = routes.activities(card.category);
  return (
    <CleanPage events={false}>
      <Crumbs
        back={category}
        path={[
          { label: "Activities", href: routes.activities() },
          { label: categoryBySlug(card.category)!.short, href: category },
          { label: card.title },
        ]}
      />

      <article className={cx(t.container, s.columns)} aria-labelledby="activity-title">
        <div className={s.head}>
          <p className={cx(t.eyebrow, s.eyebrow)}>{[page.categoryName, card.tags[0]].filter(Boolean).join(" · ")}</p>
          <h1 id="activity-title" className={s.title}>
            {card.title}
          </h1>
          <div className={s.metaRow}>
            <div className={s.meta}>
              <Rating rating={card.rating} />
              <Place>{card.place === card.city ? card.place : `${card.place}, ${card.city}`}</Place>
              {provider.verified && <Verified />}
            </div>
            <div className={s.actions}>
              <SaveButton id={card.id} title={card.title} className={t.iconButton}>
                <BookmarkIcon />
              </SaveButton>
              <ShareActivity activity={card} className={t.iconButton}>
                <ShareIcon />
              </ShareActivity>
            </div>
          </div>
          <div className={s.cover}>
            <ActivityPicture activity={card} sizes="(max-width: 63.9375em) 100vw, 50rem" eager />
          </div>
        </div>

        <aside className={s.side} aria-label="Price and contact">
          <div className={s.box}>
            {page.over && <p className={s.over}>{DETAIL_COPY.over}</p>}
            <p className={card.price === undefined ? s.onRequest : s.price}>
              {card.priceLabel} <span className={s.unit}>{basisText(card)}</span>
            </p>
            {card.dates && <p className={s.dates}>{card.dates}</p>}
            <p className={s.small}>{[card.when, card.ages].filter(Boolean).join("  ·  ")}</p>
            <hr className={s.rule} />
            <ContactButtons contacts={page.contacts} track={{ listingId: card.id }} />
            <p className={s.note}>{ACTIVITIES_COPY.noPayment}</p>
          </div>
          <div className={s.box}>
            <div className={s.provider}>
              <Avatar provider={provider} />
              <div>
                <p className={s.providerName}>{provider.name}</p>
                {provider.verified && <Verified />}
              </div>
            </div>
            <Link href={providerHref(provider)} className={cx(s.link, s.seeProvider)}>
              {DETAIL_COPY.seeProvider}&nbsp;&nbsp;→
            </Link>
          </div>
        </aside>

        <div className={s.body}>
          <section aria-labelledby="about">
            <h2 id="about" className={s.heading}>
              {DETAIL_COPY.about}
            </h2>
            <p className={s.prose}>{page.description}</p>
            <dl className={s.facts}>
              {activityFacts(page).map((fact) => (
                <div key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {page.included.length + page.extras.length > 0 && (
            <div className={s.lists}>
              <List title={DETAIL_COPY.included} items={page.included} />
              <List title={DETAIL_COPY.extras} items={page.extras} />
            </div>
          )}

          {page.address && (
            <section aria-labelledby="where">
              <h2 id="where" className={s.heading}>
                {DETAIL_COPY.where}
              </h2>
              <p className={s.address}>{page.address.text}</p>
              <p className={s.small}>{DETAIL_COPY.addressNote}</p>
              <div className={s.map}>
                <EventMap address={page.address.text} />
              </div>
              <a href={page.address.map} target="_blank" rel="noreferrer" className={s.link}>
                {DETAIL_COPY.directions}&nbsp;&nbsp;→
              </a>
            </section>
          )}

          {card.rating && (
            <section className={s.ruled} aria-labelledby="reviews">
              <p className={t.eyebrow}>{DETAIL_COPY.reviewsEyebrow}</p>
              <h2 id="reviews" className={cx(b.sectionTitle, s.eyebrowed)}>
                {DETAIL_COPY.reviews}
              </h2>
              <p className={s.score}>
                <span className={s.average}>{card.rating.average.toFixed(1)}</span>
                <span>
                  {/* Five stars, coloured as far as the average. */}
                  <span
                    className={s.stars}
                    style={{ "--stars": `${card.rating.average * 20}%` } as React.CSSProperties}
                    role="img"
                    aria-label={`${card.rating.average.toFixed(1)} out of 5`}
                  >
                    ★★★★★
                  </span>
                  <span className={s.small}>
                    {card.rating.count} {card.rating.count === 1 ? "review" : "reviews"}
                  </span>
                </span>
              </p>
            </section>
          )}

          {provider.checks.length > 0 && (
            <section className={s.ruled} aria-labelledby="checks">
              <h2 id="checks" className={s.heading}>
                {DETAIL_COPY.checks}
              </h2>
              <Checks checks={provider.checks} />
            </section>
          )}

          <Report question={DETAIL_COPY.reportActivity} about={card.title} />
        </div>
      </article>

      {page.related.length > 0 && (
        <section className={b.related} aria-labelledby="related">
          <div className={t.container}>
            <h2 id="related" className={cx(b.sectionTitle, s.relatedTitle)}>
              {DETAIL_COPY.related}
            </h2>
            <ActivityGrid activities={page.related} />
          </div>
        </section>
      )}
    </CleanPage>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section>
      <h2 className={s.heading}>{title}</h2>
      <ul className={s.bullets}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
