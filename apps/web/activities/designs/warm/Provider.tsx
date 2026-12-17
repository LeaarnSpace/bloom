import { routes } from "@bloom/design-kit";
import { ACTIVITIES_COPY } from "@/activities/lib/copy";
import type { ProviderPage } from "@/activities/lib/detail";
import { DETAIL_COPY as COPY, experience, openActivities, programmesBy } from "@/activities/lib/detail-copy";
import { Crumbs } from "@/site/components/Crumbs";
import { WarmPage } from "@/site/designs/warm/Shell";
import t from "@/site/designs/warm/tokens.module.css";
import { ActivityCard } from "./ActivityCard";
import { Checks, ContactLinks, Place, ProviderBadge, Rating, Report, Section, Verified } from "./parts";
import s from "./detail.module.css";

/** A provider's profile (Figma 703:17621), with only what we hold about them. */
export function WarmProvider({ page }: { page: ProviderPage }) {
  const { provider: p, activities, contacts } = page;
  return (
    <WarmPage events={false}>
      <Crumbs
        filled
        back={routes.activities()}
        path={[{ label: "Activities", href: routes.activities() }, { label: p.name }]}
      />
      <article className={`${t.container} ${s.profile}`} aria-labelledby="provider-name">
        <header className={s.banner}>
          <ProviderBadge provider={p} className={s.logo} />
          <div className={s.topText}>
            <h1 id="provider-name" className={s.title}>
              {p.name}
            </h1>
            <div className={s.meta}>
              {p.verified && <Verified />}
              <Rating rating={p.rating} />
              {p.place && <Place>{p.place}</Place>}
              {!!p.years && <span>{experience(p.years)}</span>}
            </div>
          </div>
        </header>

        <div className={s.columns}>
          <aside className={s.contactArea}>
            <Section id="contact" title={COPY.contact}>
              <ContactLinks contacts={contacts} ids={{ providerId: p.id }} />
              <p className={s.note}>{ACTIVITIES_COPY.noPayment}</p>
            </Section>
          </aside>
          <div className={s.main}>
            {p.description && (
              <Section id="about" title={`About ${p.name}`}>
                <p className={s.prose}>{p.description}</p>
              </Section>
            )}
            <Section large id="activities" title={programmesBy(p)} className={`${s.box} ${s.programmes}`}>
              <p className={s.prose}>{openActivities(page)}</p>
              {activities.map((activity) => (
                <ActivityCard key={activity.id} activity={activity} />
              ))}
            </Section>
            {p.checks.length > 0 && (
              <Section id="checks" title={COPY.providerChecks}>
                <Checks checks={p.checks} />
              </Section>
            )}
          </div>
        </div>
        <Report question={COPY.reportProvider} about={p.name} />
      </article>
    </WarmPage>
  );
}
