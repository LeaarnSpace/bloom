import { Alert, Breadcrumbs, BulletList, Card, PageIntro, Pill, Section, formatDate, localDay } from "@bloom/app-ui";
import { findPlan, formatNaira, trialOffer, type FeatureKey } from "@bloom/core";
import type { Metadata } from "next";
import { requireUser, getCurrentProvider } from "@/lib/session";
import { getEntitlement, getPlanCatalog, monthsFreeYearly } from "@/lib/plan";
import s from "./plans.module.css";

export const metadata: Metadata = { title: "Plans" };

// A trimmed version of Figma 850:16701 "Provider Plans" (phones 3287:68009):
// the hero and the two plan cards with the frame's copy. Plans, prices, trial length and
// feature lists come from the catalog the back office edits. Billing isn't
// built, so there is no upgrade button yet.
export default async function PlansPage() {
  await requireUser();
  const provider = await getCurrentProvider();
  const [catalog, entitlement] = await Promise.all([getPlanCatalog(), getEntitlement(provider)]);
  const free = findPlan(catalog, "free");
  const pro = findPlan(catalog, "pro");
  const names = new Map(catalog.features.map((f) => [f.key, f.name]));
  const namesOf = (keys: readonly FeatureKey[]) => keys.map((k) => names.get(k) ?? k);
  // The Pro card lists only what Pro adds on top of Free.
  const proExtras = pro?.features.filter((k) => !free?.features.includes(k)) ?? [];
  const monthsFree = pro ? monthsFreeYearly(pro) : 0;
  const trialEnds =
    entitlement.source === "trial" && entitlement.trialEndsAt
      ? formatDate(localDay(entitlement.trialEndsAt, provider?.timeZone))
      : undefined;

  return (
    <>
      <Breadcrumbs backHref="/dashboard" crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Plans" }]} />
      <Section spacing="intro">
        <PageIntro
          eyebrow="PLANS"
          title={
            <span className={s.title}>
              Free to list. <strong>Pro to grow.</strong>
            </span>
          }
          lead="Every provider starts free. Pro adds insights, a richer profile and a lead inbox that shows you who is interested."
        />
      </Section>
      <Section tone="subtle" spacing="content">
        <div className={s.stack}>
          <Alert tone="info">
            {catalog.previewAllPro
              ? "Every Pro feature is switched on for all providers while Bloom is in preview."
              : trialEnds
                ? `Your ${entitlement.planName} trial ends on ${trialEnds}. After that you are back on Free.`
                : `Pro upgrades are not open yet. We will let you know here as soon as you can ${
                    pro && trialOffer(pro) ? "start a free trial" : "upgrade"
                  }.`}
          </Alert>
          <div className={s.plans}>
            {free && (
              <Card variant="form">
                <div className={s.plan}>
                  <div className={s.top}>
                    <span className={`${s.bar} ${s.barFree}`} aria-hidden="true" />
                    <div className={s.head}>
                      <h2 className={s.name}>{free.name}</h2>
                      {entitlement.plan === "free" && <Pill tone="info">Your plan</Pill>}
                    </div>
                    <p className={s.highlight}>Free while Bloom grows</p>
                  </div>
                  <p className={s.lead}>Everything you need to be found by parents and to start conversations.</p>
                  <BulletList size="md" items={namesOf(free.features)} />
                </div>
              </Card>
            )}
            {pro && (
              <Card variant="form">
                <div className={s.plan}>
                  <div className={s.top}>
                    <span className={`${s.bar} ${s.barPro}`} aria-hidden="true" />
                    <div className={s.head}>
                      <h2 className={s.name}>{pro.name}</h2>
                      <Pill tone="pro">{entitlement.plan === "pro" ? "Your plan" : pro.name}</Pill>
                    </div>
                    {pro.priceMonthly != null && <p className={s.price}>{formatNaira(pro.priceMonthly)} / month</p>}
                    {pro.priceYearly != null && (
                      <p className={s.note}>
                        {pro.priceMonthly != null ? "or " : ""}
                        {formatNaira(pro.priceYearly)} / year
                        {monthsFree > 0 && `, which is ${monthsFree} month${monthsFree === 1 ? "" : "s"} free`}
                      </p>
                    )}
                    {trialOffer(pro) && (
                      <p className={s.highlight}>{trialOffer(pro)}-day free trial. Cancel any time.</p>
                    )}
                  </div>
                  <p className={s.lead}>
                    Insights, a richer profile and the full details of every parent who shows interest.
                  </p>
                  <BulletList size="md" items={namesOf(proExtras)} />
                </div>
              </Card>
            )}
          </div>
        </div>
      </Section>
    </>
  );
}
