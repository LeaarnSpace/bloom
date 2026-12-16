import { routes } from "@bloom/design-kit";
import type { ProviderPage } from "@/activities/lib/detail";
import { DETAIL_COPY, openActivities, programmesBy } from "@/activities/lib/detail-copy";
import { Crumbs } from "@/events/components/Crumbs";
import { CleanPage } from "@/events/designs/clean/Shell";
import t from "@/events/designs/clean/tokens.module.css";
import { cx } from "@/events/lib/cx";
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
              {provider.years !== undefined && provider.years > 0 && (
                <span>
                  {provider.years} {provider.years === 1 ? "year" : "years"} of experience
                </span>
              )}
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
              PROVIDER CHECKS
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
