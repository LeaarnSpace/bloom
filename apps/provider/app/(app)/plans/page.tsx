import { Alert, Breadcrumbs, BulletList, Card, PageIntro, Pill, Section } from "@bloom/app-ui";
import type { Metadata } from "next";
import { requireUser, getCurrentProvider } from "@/lib/session";
import { hasPro, UNLOCK_ALL } from "@/lib/plan";
import s from "./plans.module.css";

export const metadata: Metadata = { title: "Plans" };

const FREE = [
  "Public profile and listings",
  "Verification badges (Listed to Bloom Trusted)",
  "Parent enquiries and chat",
  "A count of parents who showed interest",
  "Reviews from parents who attended",
];

const PRO = [
  "Insights: profile views, saves, enquiries, trials and enrolments",
  "Parent interest and waitlist",
  "Unmet demand in your area",
  "Benchmarking against similar providers",
  "Rich profile: photo and video gallery, fee breakdown, programme outline and an optional banner",
  "Trial and open-day booking",
  "WhatsApp handoff with context attached",
  "Lead inbox with the details parents agree to share",
];

// A trimmed version of Figma 850:16701 "Provider Plans": the hero and the
// two plan cards with the frame's copy. Billing isn't built, so there is no
// upgrade button yet.
export default async function PlansPage() {
  await requireUser();
  const provider = await getCurrentProvider();
  const pro = hasPro(provider);

  return (
    <>
      <Breadcrumbs backHref="/dashboard" crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Plans" }]} />
      <Section tone="subtle" spacing="intro">
        <PageIntro
          eyebrow="PLANS"
          title="Free and Pro"
          lead="Every provider starts free. Pro adds insights, a richer profile and a lead inbox that shows you who is interested."
        />
      </Section>
      <Section spacing="content">
        <div className={s.stack}>
          <Alert tone="info">
            {UNLOCK_ALL
              ? "Every Pro feature is switched on for all providers while Bloom is in preview."
              : "Pro upgrades are not open yet. We will let you know here as soon as you can start a free trial."}
          </Alert>
          <div className={s.plans}>
            <Card variant="form">
              <div className={s.head}>
                <h2 className={s.name}>Free</h2>
                {!pro && <Pill tone="info">Your plan</Pill>}
              </div>
              <p className={s.price}>Free while Bloom grows</p>
              <p className={s.lead}>Everything you need to be found by parents and to start conversations.</p>
              <BulletList size="md" items={FREE} />
            </Card>
            <Card variant="form">
              <div className={s.head}>
                <h2 className={s.name}>Pro</h2>
                <Pill tone="pro">{pro ? "Your plan" : "Pro"}</Pill>
              </div>
              <div>
                <p className={s.price}>₦7,500 / month</p>
                <p className={s.note}>or ₦75,000 / year, which is 2 months free</p>
                <p className={s.note}>30-day free trial. Cancel any time.</p>
              </div>
              <p className={s.lead}>
                Insights, a richer profile and the full details of every parent who shows interest.
              </p>
              <BulletList size="md" items={PRO} />
            </Card>
          </div>
        </div>
      </Section>
    </>
  );
}
