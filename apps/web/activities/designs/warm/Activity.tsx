import type { CSSProperties } from "react";
import Link from "next/link";
import { categoryBySlug } from "@bloom/core";
import { routes } from "@bloom/design-kit";
import { ActivityPicture } from "@/activities/components/ActivityPicture";
import { ShareActivity } from "@/activities/components/ShareActivity";
import { ACTIVITIES_COPY } from "@/activities/lib/copy";
import type { ActivityPage } from "@/activities/lib/detail";
import { activityFacts, basisText, DETAIL_COPY as COPY } from "@/activities/lib/detail-copy";
import { providerHref } from "@/activities/lib/paths";
import { Crumbs } from "@/events/components/Crumbs";
import { EventMap } from "@/events/components/EventMap";
import { SaveButton } from "@/events/components/SaveButton";
import { BookmarkIcon, ExternalIcon, ShareIcon } from "@/events/designs/warm/icons";
import { WarmPage } from "@/events/designs/warm/Shell";
import t from "@/events/designs/warm/tokens.module.css";
import { ActivityCard } from "./ActivityCard";
import { Checks, ContactLinks, Place, ProviderBadge, Rating, Report, Section, Verified } from "./parts";
import s from "./detail.module.css";

/** "Bloom Activity detail" (Figma 703:16520). */
export function WarmActivity({ page }: { page: ActivityPage }) {
  const { card, provider } = page;
  const category = routes.activities(card.category);
  return (
    <WarmPage events={false}>
      <Crumbs
        back={category}
        path={[
          { label: "Activities", href: routes.activities() },
          { label: categoryBySlug(card.category)!.short, href: category },
          { label: card.title },
        ]}
      />
      <article className={t.container} aria-labelledby="activity-title">
        <header className={s.top}>
          <div className={s.topText}>
            <p className={s.eyebrow}>{[page.categoryName, card.tags[0]].filter(Boolean).join(" · ")}</p>
            <h1 id="activity-title" className={s.title}>
              {card.title}
            </h1>
            <div className={s.meta}>
              <Link href={providerHref(provider)} className={s.by}>
                by <strong>{provider.name}</strong>
              </Link>
              <Rating rating={card.rating} />
              <Place>{card.place === card.city ? card.place : `${card.place}, ${card.city}`}</Place>
              {provider.verified && <Verified />}
            </div>
          </div>
          <div className={s.actions}>
            <ShareActivity activity={card} className={s.roundButton}>
              <ShareIcon />
            </ShareActivity>
            <SaveButton id={card.id} title={card.title} className={s.roundButton}>
              <BookmarkIcon />
            </SaveButton>
          </div>
        </header>

        {page.over && <p className={s.over}>{COPY.over}</p>}

        <div className={s.columns}>
          <div className={s.media}>
            <ActivityPicture activity={card} sizes="(max-width: 63.9375em) 100vw, 57rem" eager />
          </div>

          <aside className={s.contactArea} aria-label="Price and contact">
            <div className={s.box}>
              <div>
                <p className={card.price === undefined ? s.onRequest : s.price}>
                  {card.priceLabel} <span className={s.basis}>{basisText(card)}</span>
                </p>
                {card.dates && <p className={s.dates}>{card.dates}</p>}
                <p className={s.note}>{[card.when, card.ages].filter(Boolean).join(" · ")}</p>
              </div>
              <hr className={s.rule} />
              <ContactLinks contacts={page.contacts} ids={{ listingId: card.id }} />
              <p className={s.note}>{ACTIVITIES_COPY.noPayment}</p>
            </div>
          </aside>

          <div className={s.main}>
            <dl className={s.facts}>
              {activityFacts(page).map((fact) => (
                <div key={fact.label} className={s.fact}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
            <Section id="about" title={COPY.about} className={s.plain}>
              <p className={s.prose}>{page.description}</p>
            </Section>
            {page.included.length + page.extras.length > 0 && (
              <div className={s.lists}>
                <List id="included" title={COPY.included} items={page.included} />
                <List id="extras" title={COPY.extras} items={page.extras} />
              </div>
            )}
            {card.rating && (
              <Section id="reviews" title={COPY.reviews} large>
                <p className={s.score}>
                  <span className={s.average}>{card.rating.average.toFixed(1)}</span>
                  <span>
                    {/* Five stars, coloured as far as the average. */}
                    <span
                      className={s.stars}
                      style={{ "--stars": `${card.rating.average * 20}%` } as CSSProperties}
                      role="img"
                      aria-label={`${card.rating.average.toFixed(1)} out of 5`}
                    >
                      ★★★★★
                    </span>
                    <span className={s.note}>
                      {card.rating.count} {card.rating.count === 1 ? "review" : "reviews"}
                    </span>
                  </span>
                </p>
              </Section>
            )}
            {provider.checks.length > 0 && (
              <Section id="checks" title={COPY.checks}>
                <Checks checks={provider.checks} />
              </Section>
            )}
          </div>

          <div className={s.more}>
            {page.address && (
              <Section id="where" title={COPY.where}>
                <div>
                  <p className={s.address}>{page.address.text}</p>
                  <p className={s.note}>{COPY.addressNote}</p>
                </div>
                <a href={page.address.map} target="_blank" rel="noreferrer" className={s.link}>
                  {COPY.directions}
                  <ExternalIcon />
                </a>
                <EventMap address={page.address.text} className={s.map} />
              </Section>
            )}
            <section className={s.box} aria-label="Provider">
              <div className={s.providerHead}>
                <ProviderBadge provider={provider} className={s.avatar} />
                <div className={s.providerName}>
                  <p>{provider.name}</p>
                  {provider.verified && <Verified />}
                </div>
              </div>
              <Link href={providerHref(provider)} className={s.link}>
                {COPY.seeProvider} →
              </Link>
            </section>
          </div>
        </div>
        <Report question={COPY.reportActivity} about={card.title} />
      </article>

      {page.related.length > 0 && (
        <section className={s.related} aria-labelledby="related">
          <div className={t.container}>
            <div className={s.relatedHead}>
              <h2 id="related" className={s.largeTitle}>
                {COPY.related}
              </h2>
              <Link href={routes.activities()} className={s.seeAll}>
                {ACTIVITIES_COPY.seeAll} →
              </Link>
            </div>
            <div className={s.relatedCards}>
              {page.related.map((activity) => (
                <ActivityCard key={activity.id} activity={activity} tall />
              ))}
            </div>
          </div>
        </section>
      )}
    </WarmPage>
  );
}

function List({ id, title, items }: { id: string; title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <Section id={id} title={title}>
      <ul className={s.bullets}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </Section>
  );
}
