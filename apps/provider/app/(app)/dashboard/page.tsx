import {
  ButtonLink,
  Card,
  CardHeading,
  ChipMenu,
  LockedCard,
  PageIntro,
  PromoBanner,
  Section,
  Sparkline,
  TextLink,
} from "@bloom/app-ui";
import { formatCount, hasFeature, lastLocalDays } from "@bloom/core";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PlanPill } from "@/app/_components/PlanPill";
import { getEntitlement } from "@/lib/plan";
import { profileChecklist, trustBadge } from "@/lib/provider-view";
import { homePathFor, requireProvider } from "@/lib/session";
import { services } from "@/services";
import { Insights } from "./_components/Insights";
import s from "./dashboard.module.css";

export const metadata: Metadata = { title: "Dashboard" };

const RANGES = [
  { days: 7, label: "Last 7 days", unit: "new in the last 7 days" },
  { days: 30, label: "Last 30 days", unit: "new this month" },
  { days: 90, label: "Last 90 days", unit: "new in the last 90 days" },
];

function href(days: number, listing: string): string {
  const q = new URLSearchParams();
  if (days !== 30) q.set("days", String(days));
  if (listing) q.set("listing", listing);
  const qs = q.toString();
  return qs ? `/dashboard?${qs}` : "/dashboard";
}

// Figma 851:17042 "Provider Dashboard (Free)". Each Pro block opens when the
// provider's plan includes its feature (see lib/plan.ts) and is shown locked otherwise.
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; listing?: string }>;
}) {
  const { provider } = await requireProvider();
  if (!provider.publishedAt) {
    // Onboarding isn't finished: the dashboard opens once the profile is published.
    redirect(homePathFor(provider));
  }
  const params = await searchParams;
  const range = RANGES.find((r) => String(r.days) === params.days) ?? RANGES[1]!;
  // Days are calendar days in the provider's zone; the port turns them into UTC bounds.
  const period = lastLocalDays(range.days, provider.timeZone);
  const [entitlement, allListings, stats] = await Promise.all([
    getEntitlement(provider),
    services.listings.listByProvider(provider.id),
    services.providerStats.summary(provider.id, period),
  ]);
  const can = {
    leads: hasFeature(entitlement, "lead_inbox"),
    insights: hasFeature(entitlement, "insights"),
    richProfile: hasFeature(entitlement, "rich_profile"),
    trials: hasFeature(entitlement, "trials_open_days"),
    whatsapp: hasFeature(entitlement, "whatsapp_handoff"),
  };
  // Only the insights blocks read these.
  const [enquiries, leads] = await Promise.all([
    can.insights ? services.enquiries.listByProvider(provider.id) : [],
    can.insights ? services.enquiries.listLeads(provider.id) : [],
  ]);
  const listings = allListings.filter((l) => l.status !== "draft");
  const listing = listings.find((l) => l.id === params.listing);
  // Interest = parents who tapped a contact button. Across all listings this
  // is unique parents; for one listing the port only has its tap count.
  const interested = listing
    ? (stats.byListing.find((b) => b.listingId === listing.id)?.counts.contact_click ?? 0)
    : stats.totals.contact_click.uniqueVisitors;

  const badge = trustBadge(provider);
  const checks = profileChecklist(provider).filter((c) => ["details", "cac", "safety"].includes(c.key));

  return (
    <>
      <Section tone="subtle" spacing="intro">
        <PageIntro
          eyebrow="DASHBOARD"
          eyebrowExtra={<PlanPill entitlement={entitlement} />}
          title={provider.name}
          aside={
            <div className={s.filters}>
              <ChipMenu
                label="Period"
                current={href(range.days, listing?.id ?? "")}
                options={RANGES.map((r) => ({ href: href(r.days, listing?.id ?? ""), label: r.label }))}
              />
              <ChipMenu
                label="Listing"
                current={href(range.days, listing?.id ?? "")}
                options={[
                  { href: href(range.days, ""), label: "All listings" },
                  ...listings.map((l) => ({ href: href(range.days, l.id), label: l.title })),
                ]}
              />
            </div>
          }
        />
      </Section>
      <Section spacing="content">
        <div className={s.content}>
          {entitlement.plan === "free" && (
            <PromoBanner
              title="See who is interested, and why"
              action={<ButtonLink href="/plans">Upgrade to Pro</ButtonLink>}
            >
              Pro shows parent details, funnel insights, unmet demand and benchmarking, and lets you reply from one
              inbox.
            </PromoBanner>
          )}
          <div className={s.two}>
            <Card variant="panel" className={s.tile}>
              <CardHeading eyebrow="LEADS" title="Parents who showed interest" />
              <p className={s.count}>{formatCount(interested)}</p>
              <p className={s.countUnit}>
                {range.unit}
                {listing && ` · ${listing.title}`}
              </p>
              {!listing && <Sparkline values={stats.daily.map((d) => d.counts.contact_click)} className={s.spark} />}
              {can.leads ? (
                <>
                  <p className={s.tileBody}>See who they are, what they asked for, and reply from your leads inbox.</p>
                  <TextLink href="/enquiries/leads" size="sm" weight="semibold" arrow="forward">
                    Open your leads
                  </TextLink>
                </>
              ) : (
                <>
                  <p className={s.tileBody}>
                    Free plans show how many parents showed interest. Upgrade to see their details and reply.
                  </p>
                  <TextLink href="/plans" size="sm" weight="semibold" arrow="forward">
                    Upgrade to see details
                  </TextLink>
                </>
              )}
            </Card>
            <Card variant="panel" className={s.tile}>
              <CardHeading eyebrow="VERIFICATION" title={badge.headline} />
              <dl className={s.checks}>
                {checks.map((c) => (
                  <div key={c.key}>
                    <dt>{c.title}</dt>
                    <dd>{c.status.replace(" — ", ", ").replace(", not required", "")}</dd>
                  </div>
                ))}
              </dl>
              <TextLink href="/profile/preview" size="sm" weight="semibold" arrow="forward">
                View verification status
              </TextLink>
            </Card>
          </div>
          <section className={s.grow} aria-labelledby="grow-title">
            <h2 id="grow-title" className={s.growTitle}>
              Grow your profile
            </h2>
            <div className={s.three}>
              <LockedCard
                locked={!can.richProfile}
                eyebrow="PROFILE"
                title="Make your profile stand out"
                action={
                  <TextLink href="/profile/details" size="sm" weight="semibold" arrow="forward">
                    Edit your profile
                  </TextLink>
                }
              >
                Gallery, fee breakdown and programme outline.
              </LockedCard>
              <LockedCard
                locked={!can.trials}
                eyebrow="TRIALS"
                title="Trials and open days"
                action={
                  <TextLink href="/enquiries?status=trial" size="sm" weight="semibold" arrow="forward">
                    See agreed trials
                  </TextLink>
                }
              >
                Let parents book a slot straight from your listing.
              </LockedCard>
              <LockedCard
                locked={!can.whatsapp}
                eyebrow="WHATSAPP"
                title="WhatsApp handoff"
                action={<p className={s.note}>Not built yet: leads arrive in your Bloom inbox for now.</p>}
              >
                Get new leads in your WhatsApp Business.
              </LockedCard>
            </div>
          </section>
          {can.insights ? (
            <Insights
              stats={stats}
              range={period}
              listing={listing}
              listings={listings}
              enquiries={enquiries}
              leads={leads}
            />
          ) : (
            <div className={s.two}>
              <LockedCard bars eyebrow="INSIGHTS" title="How parents move to enrolment">
                Profile views, saves, enquiries, trials and enrolments.
              </LockedCard>
              <LockedCard bars eyebrow="PARENT INTEREST" title="Interest and waitlist">
                Who is interested in each listing and who is waiting.
              </LockedCard>
              <LockedCard bars eyebrow="UNMET DEMAND" title="What parents near you cannot find">
                Searches with few or no matching listings.
              </LockedCard>
              <LockedCard bars eyebrow="BENCHMARKING" title="How you compare">
                Your fee and profile against similar providers within 5 km.
              </LockedCard>
            </div>
          )}
        </div>
      </Section>
    </>
  );
}
