import { cx } from "@bloom/core";
import { routes } from "@bloom/design-kit";
import type { ProviderPage } from "@/activities/lib/detail";
import { DETAIL_COPY, experience, openActivities, programmesBy } from "@/activities/lib/detail-copy";
import { Crumbs } from "@/site/components/Crumbs";
import { CleanPage } from "@/site/designs/clean/Shell";
import t from "@/site/designs/clean/tokens.module.css";
import { ActivityGrid } from "./ActivityCard";
import { ContactButtons } from "./Contact";
import { Avatar, Checks, Place, Rating, Report, Verified } from "./parts";
import b from "./activities.module.css";
import s from "./detail.module.css";

// "Provider profile" (434:5725).
export function CleanProvider({ page }: { page: ProviderPage }) {
  const { provider, contacts, activities } = page;
  return (
    <CleanPage events={false}>
      <Crumbs
        filled
        back={routes.activities()}
        path={[{ label: "Activities", href: routes.activities() }, { label: provider.name }]}
      />

      <header className={s.profile}>
        <div className={cx(t.container, s.profileRow)}>
          <Avatar provider={provider} className={s.bigAvatar} />
          <div className={s.profileText}>
            <h1 className={s.title}>{provider.name}</h1>
            <div className={s.meta}>
              {provider.verified && <Verified />}
              <Rating rating={provider.rating} />
              {provider.place && <Place>{provider.place}</Place>}
              {!!provider.years && <span>{experience(provider.years)}</span>}
            </div>
          </div>
          <div className={s.profileActions}>
            <ContactButtons contacts={contacts} track={{ providerId: provider.id }} />
          </div>
        </div>
      </header>

      <div className={cx(t.container, s.about)}>
        <section aria-labelledby="about">
          <h2 id="about" className={s.heading}>
            About {provider.name}
          </h2>
          <p className={s.prose}>{provider.description}</p>
        </section>
        {provider.checks.length > 0 && (
          <section aria-labelledby="checks">
            <h2 id="checks" className={cx(t.eyebrow, s.checksTitle)}>
              {DETAIL_COPY.providerChecks}
            </h2>
            <Checks checks={provider.checks} />
          </section>
        )}
      </div>

      <section className={b.related} aria-labelledby="programmes">
        <div className={t.container}>
          <h2 id="programmes" className={b.sectionTitle}>
            {programmesBy(provider)}
          </h2>
          <p className={b.sectionLead}>{openActivities(page)}</p>
          {activities.length > 0 && <ActivityGrid activities={activities} />}
          <Report question={DETAIL_COPY.reportProvider} about={provider.name} />
        </div>
      </section>
    </CleanPage>
  );
}
