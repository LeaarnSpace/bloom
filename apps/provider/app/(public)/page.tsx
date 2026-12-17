import { BulletList, ButtonLink, Eyebrow, Pill, Section } from "@bloom/app-ui";
import { redirect } from "next/navigation";
import { findPlan, formatNaira, trialOffer, type Plan } from "@bloom/core";
import { getPlanCatalog } from "@/lib/plan";
import { getCurrentUser } from "@/lib/session";
import s from "./landing.module.css";

// Figma 439:9035 "Provider · 01 Landing (for providers)".
const STEPS = [
  [
    "Create your profile",
    "Tell parents who you are, what you teach and where. Add your logo, experience and qualifications.",
  ],
  ["Get verified", "Submit your CAC details. We check them and show the right trust badge on your profile."],
  ["Add listings", "Publish each programme with dates, age bands, price and what is included."],
  ["Answer enquiries", "Reply to parents in chat, send policies and price lists, and agree trial details."],
];

const TIERS = [
  { name: "Listed", body: "Basic details and a “Not yet verified” label", badge: s.badgeListed, icon: null },
  { name: "Identity verified", body: "CAC details checked and matched", badge: s.badgeIdentity, icon: "check" },
  { name: "Bloom Verified", body: "Address and credentials checked by Bloom", badge: s.badgeVerified, icon: "check" },
  { name: "Bloom Trusted", body: "Earned through verified parent reviews", badge: s.badgeTrusted, icon: "star" },
] as const;

const FEATURES = [
  ["Listings", "Recurring or one-off programmes, with dates, age bands, price and inclusions."],
  ["Enquiry inbox", "See the activity context, reply in chat and use quick actions for policies and price lists."],
  ["Reviews from real parents", "Attended-only reviews, with the option to reply publicly."],
];

function TierIcon({ icon }: { icon: "check" | "star" | null }) {
  if (!icon) return null;
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d={
          icon === "check"
            ? "M5 12.5L10 17.5L19 7"
            : "M12 3L14.6 9L21 9.6L16.2 13.8L17.7 20L12 16.7L6.3 20L7.8 13.8L3 9.6L9.4 9L12 3Z"
        }
      />
    </svg>
  );
}

// "From ₦7,500 / month, with a 30-day free trial", from the plan catalog;
// either half is left out when the plan has no price or no trial.
function proPriceLine(plan: Plan | undefined): string | undefined {
  if (!plan) return undefined;
  const price = plan.priceMonthly != null ? `From ${formatNaira(plan.priceMonthly)} / month` : undefined;
  const days = trialOffer(plan);
  const trial = days ? `${days}-day free trial` : undefined;
  if (price && trial) return `${price}, with a ${trial}`;
  return price ?? (trial && `Start with a ${trial}`);
}

export default async function LandingPage() {
  const [user, catalog] = await Promise.all([getCurrentUser(), getPlanCatalog()]);
  if (user) redirect("/dashboard");
  const freeName = findPlan(catalog, "free")?.name ?? "Free";
  const pro = findPlan(catalog, "pro");
  const proPrice = proPriceLine(pro);
  return (
    <>
      <section className={s.hero}>
        <div className={s.heroInner}>
          <div className={s.heroText}>
            <Eyebrow>FOR PROVIDERS</Eyebrow>
            <h1 className={s.heroTitle}>
              <strong>Reach</strong> families
              <br />
              looking for you
            </h1>
            <p className={s.heroLead}>
              List your programme on Bloom, build trust with verified credentials and answer parents’ questions in one
              place. Free to list while we grow.
            </p>
            <div className={s.actions}>
              <ButtonLink href="/signup">Create provider account</ButtonLink>
              <ButtonLink href="#verification" variant="secondary">
                See how verification works
              </ButtonLink>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- static vector art */}
          <img className={s.heroArt} src="/images/family.svg" alt="" width={541} height={361} />
        </div>
      </section>

      <Section spacing="content" className={s.block}>
        <h2 className={s.h2}>From sign-up to your first enquiry</h2>
        <ol className={s.steps}>
          {STEPS.map(([title, body], i) => (
            <li key={title} className={s.stepCard}>
              <span className={s.stepNum} aria-hidden="true">
                {i + 1}
              </span>
              <h3 className={s.stepTitle}>{title}</h3>
              <p className={s.stepBody}>{body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section tone="subtle" spacing="content" className={s.block} id="verification">
        <div className={s.trust}>
          <div className={s.trustText}>
            <h2 className={s.h2}>Earn trust parents can see</h2>
            <p className={s.trustLead}>
              Every provider starts as Listed. Verify your identity and address, and parent reviews add the Bloom
              Trusted badge over time.
            </p>
          </div>
          <ul className={s.tiers}>
            {TIERS.map((t) => (
              <li key={t.name} className={s.tier}>
                <span className={`${s.badge} ${t.badge}`}>
                  <TierIcon icon={t.icon} />
                </span>
                <span className={s.tierText}>
                  <span className={s.tierName}>{t.name}</span>
                  <span className={s.tierBody}>{t.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section spacing="content" className={s.block}>
        <h2 className={s.h2}>Everything in one place</h2>
        <ul className={s.features}>
          {FEATURES.map(([title, body]) => (
            <li key={title} className={s.feature}>
              <h3 className={s.featureTitle}>{title}</h3>
              <p className={s.featureBody}>{body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="subtle" spacing="content" className={s.block} id="plans">
        <Eyebrow>PLANS</Eyebrow>
        <h2 className={s.h2}>Start free. Grow with Pro.</h2>
        <div className={s.plans}>
          <div className={s.plan}>
            <span className={`${s.planBar} ${s.planBarFree}`} aria-hidden="true" />
            <h3 className={s.planName}>{freeName}</h3>
            <p className={s.planLead}>Be found by parents and start conversations.</p>
            <BulletList
              size="md"
              items={[
                "Public profile and listings",
                "Verification badges",
                "Enquiries and chat",
                "A count of interested parents",
              ]}
            />
          </div>
          <div className={s.plan}>
            <span className={`${s.planBar} ${s.planBarPro}`} aria-hidden="true" />
            <h3 className={s.planName}>
              {pro?.name ?? "Pro"} <Pill tone="pro">{pro?.name ?? "Pro"}</Pill>
            </h3>
            {proPrice && <p className={s.planPrice}>{proPrice}</p>}
            <p className={s.planLead}>Know who is interested and make it easy to choose you.</p>
            <BulletList
              size="md"
              items={[
                "Insights and benchmarking",
                "Lead inbox with parent details",
                "Trial and open-day booking",
                "WhatsApp handoff, rich profile and an optional banner",
              ]}
            />
          </div>
        </div>
        <div>
          <ButtonLink href="/plans">Compare plans</ButtonLink>
        </div>
      </Section>

      <section className={s.cta}>
        <div className={s.ctaInner}>
          <div className={s.ctaText}>
            <p className={s.ctaTitle}>Help families discover what you offer.</p>
            <p className={s.ctaBody}>Create your profile in about 10 minutes.</p>
          </div>
          <a href="/signup" className={s.ctaButton}>
            Create provider account
          </a>
        </div>
      </section>
    </>
  );
}
