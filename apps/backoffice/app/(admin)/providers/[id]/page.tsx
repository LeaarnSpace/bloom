import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  entitlementFor,
  entitlementLabel,
  type Listing,
  type Provider,
  type StoredFile,
  firstParam,
} from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { queueOrder } from "@/lib/data";
import { adminFileUrl, isImageFile } from "@/lib/files";
import { formatDate, formatDateTime } from "@/lib/format";
import { parseStatus, STATUS_LABELS } from "@/lib/review";
import { services } from "@/services";
import {
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  DataTable,
  DescriptionList,
  EmptyState,
  Notice,
  PageBody,
  PageHeader,
  RiskBadge,
  SplitLayout,
  StatusBadge,
  type Description,
} from "@/ui";
import { ReviewPanel } from "../../_components/ReviewPanel";
import { deactivateProvider, reviewProvider, setProviderPlan } from "../actions";
import { DeactivateDialog } from "./AccountForms";
import { AccountPanel } from "./AccountPanel";
import { PlanForm } from "./PlanPanel";
import planStyles from "./plan.module.css";
import f from "./provider.module.css";
import s from "../../lists.module.css";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// Read once per request: the title and the page share it.
const getProvider = cache((id: string) => services.providers.getById(id));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireAdmin();
  const provider = await getProvider((await params).id);
  return { title: `${provider?.name ?? "Provider"} · Bloom back office` };
}

// Opens through the admin-only file route; never a public URL. Pictures also
// show as a small thumbnail.
function FileLink({ file }: { file: StoredFile }) {
  const kb = Math.max(1, Math.round(file.size / 1024));
  const href = adminFileUrl(file);
  return (
    <span className={f.file}>
      {isImageFile(file) && (
        <a href={href} target="_blank" rel="noopener" tabIndex={-1} aria-hidden="true">
          {/* Admin-only file, so not next/image. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={adminFileUrl(file, 160)} alt="" className={f.thumb} loading="lazy" />
        </a>
      )}
      <span className={s.primary}>
        <a href={href} target="_blank" rel="noopener">
          {file.name}
        </a>
        <span className={s.muted}>
          {kb.toLocaleString("en-NG")} KB · uploaded {formatDate(file.uploadedAt)}
        </span>
      </span>
    </span>
  );
}

function documents(p: Provider): Description[] {
  const missing = <span className={s.muted}>Not provided</span>;
  return [
    { term: "CAC registration number", detail: p.cac?.registrationNumber ?? missing },
    { term: "Business type", detail: p.cac?.businessType ?? missing },
    { term: "CAC certificate", detail: p.cac?.certificate ? <FileLink file={p.cac.certificate} /> : missing },
    { term: "Safety policy", detail: p.safetyPolicy ? <FileLink file={p.safetyPolicy} /> : missing },
    {
      term: "Qualifications",
      full: true,
      detail: p.qualifications?.length ? (
        <ul className={s.plainList}>
          {p.qualifications.map((q) => (
            <li key={q.id}>
              {q.title}: <FileLink file={q.file} />
            </li>
          ))}
        </ul>
      ) : (
        missing
      ),
    },
  ];
}

export default async function ProviderPage({ params, searchParams }: Props) {
  await requireAdmin();
  const { id } = await params;
  const query = await searchParams;
  const decided = parseStatus(firstParam(query.decided));
  const saved = firstParam(query.saved) === "1";
  const justDeactivated = firstParam(query.deactivated) === "1";
  const reactivated = firstParam(query.reactivated) === "1";
  const [provider, listings, history, catalog, subscription, accounts] = await Promise.all([
    getProvider(id),
    services.listings.listByProvider(id),
    services.reviewLog.history("provider", id),
    services.plans.catalog(),
    services.plans.subscription(id),
    services.accounts.listForProvider(id),
  ]);
  if (!provider) notFound();
  const deactivated = !!provider.deletedAt;
  // The queue is only read for the "review next" link after a decision, which
  // a deactivated provider can't get.
  const [riskLog, pending] = await Promise.all([
    services.accounts.riskLog(accounts.map((a) => a.userId)),
    decided && !deactivated ? services.providers.listByStatus("pending") : [],
  ]);
  const risk = accounts[0]?.riskStatus;
  const next = queueOrder(pending, (p) => p.verificationSubmittedAt ?? p.createdAt).find((p) => p.id !== id);
  const hasDocuments = !!(provider.cac || provider.safetyPolicy || provider.qualifications?.length);
  // The plan they have now (as the provider app works it out), and the one
  // they're on underneath the preview.
  const now = new Date();
  const plan = entitlementFor(catalog, subscription, now);
  const own = entitlementFor({ ...catalog, previewAllPro: false }, subscription, now);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/providers">Providers</Link> <span aria-hidden="true">·</span>{" "}
            <StatusBadge status={provider.status} />
            {provider.deletedAt && <Badge tone="grey">Deactivated</Badge>}
            {risk && risk !== "CLEAR" && <RiskBadge status={risk} />}
          </>
        }
        title={provider.name}
        description={`Joined ${formatDateTime(provider.createdAt)} · ${[provider.area, provider.city].filter(Boolean).join(", ")}`}
        actions={
          <>
            {!deactivated && (
              <>
                <ButtonLink href={`/listings/new?provider=${encodeURIComponent(provider.id)}`} variant="secondary">
                  Add listing
                </ButtonLink>
                <ButtonLink href={`/providers/${encodeURIComponent(provider.id)}/edit`} variant="secondary">
                  Edit
                </ButtonLink>
              </>
            )}
            {!deactivated && (
              <DeactivateDialog
                name={provider.name}
                listings={listings.length}
                action={deactivateProvider.bind(null, provider.id)}
              />
            )}
          </>
        }
      />
      <PageBody>
        {saved && <Notice tone="success">Profile saved.</Notice>}
        {reactivated && <Notice tone="success">{provider.name} is active again.</Notice>}
        {provider.deletedAt && (
          <Notice tone={justDeactivated ? "success" : "info"}>
            {`Deactivated on ${formatDateTime(provider.deletedAt)}. The profile and listings are off Bloom and everything is kept. Reactivate it under Account risk.`}
          </Notice>
        )}
        {decided && !deactivated && (
          <Notice tone="success">
            {provider.name} is now {STATUS_LABELS[decided].toLowerCase()}.{" "}
            {next ? (
              <Link href={`/providers/${encodeURIComponent(next.id)}`}>
                Review next pending provider: {next.name} →
              </Link>
            ) : (
              "No other providers are waiting."
            )}
          </Notice>
        )}
        <SplitLayout
          main={
            <>
              <Card aria-labelledby="profile">
                <CardHeader id="profile" eyebrow="Profile" title="Business details" />
                <DescriptionList
                  items={[
                    {
                      term: "Logo",
                      detail: provider.logo ? (
                        <a href={adminFileUrl(provider.logo)} target="_blank" rel="noopener">
                          {/* Admin-only file, so not next/image. */}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={adminFileUrl(provider.logo, 160)}
                            alt={`${provider.name} logo`}
                            className={f.logo}
                          />
                        </a>
                      ) : (
                        "Not uploaded"
                      ),
                    },
                    { term: "Public address", detail: `/providers/${provider.slug}` },
                    { term: "Category", detail: provider.category ?? "Not set" },
                    { term: "City and area", detail: [provider.area, provider.city].filter(Boolean).join(", ") },
                    { term: "Phone", detail: provider.phone ?? "Not given" },
                    { term: "WhatsApp", detail: provider.whatsapp ?? "Uses phone" },
                    { term: "Public email", detail: provider.publicEmail ?? "Not given" },
                    { term: "Website", detail: provider.website ?? "Not given" },
                    {
                      term: "Experience",
                      detail:
                        provider.yearsExperience === undefined ? "Not given" : `${provider.yearsExperience} years`,
                    },
                    { term: "Plan", detail: entitlementLabel(plan) },
                    { term: "Created", detail: formatDateTime(provider.createdAt) },
                    {
                      term: "Sent for verification",
                      detail: provider.verificationSubmittedAt
                        ? formatDateTime(provider.verificationSubmittedAt)
                        : "Not yet",
                    },
                    {
                      term: "Profile published",
                      detail: provider.publishedAt ? formatDateTime(provider.publishedAt) : "Not yet",
                    },
                    { term: "Description", detail: provider.description, full: true },
                    ...(provider.experienceSummary
                      ? [{ term: "Experience summary", detail: provider.experienceSummary, full: true }]
                      : []),
                  ]}
                />
              </Card>
              <Card aria-labelledby="documents">
                <CardHeader id="documents" eyebrow="Verification" title="Documents" />
                {hasDocuments ? (
                  <DescriptionList items={documents(provider)} />
                ) : (
                  <EmptyState title="No verification documents on file">
                    The provider hasn’t uploaded CAC details, a safety policy or qualifications yet.
                  </EmptyState>
                )}
              </Card>
              {listings.length === 0 ? (
                <EmptyState title="No listings yet">This provider hasn’t added any listings.</EmptyState>
              ) : (
                <DataTable<Listing>
                  caption={`Listings by ${provider.name} (${listings.length})`}
                  rows={listings}
                  rowKey={(l) => l.id}
                  columns={[
                    {
                      header: "Listing",
                      cell: (l) => (
                        <span className={s.primary}>
                          <Link href={`/listings/${encodeURIComponent(l.id)}`}>{l.title}</Link>
                        </span>
                      ),
                    },
                    { header: "Status", cell: (l) => <StatusBadge status={l.status} /> },
                    { header: "Updated", cell: (l) => formatDate(l.updatedAt) },
                  ]}
                />
              )}
            </>
          }
          side={
            <>
              <AccountPanel
                // Drawn afresh after deactivating or reactivating, so old form messages go.
                key={provider.deletedAt ?? "active"}
                providerId={provider.id}
                accounts={accounts}
                log={riskLog}
                deactivated={!!provider.deletedAt}
              />
              <Card aria-labelledby="plan">
                <CardHeader id="plan" eyebrow="Plan" title={entitlementLabel(plan)} />
                <div className={planStyles.facts}>
                  {catalog.previewAllPro && (
                    <p>
                      Everyone has Pro while the <Link href="/plans">preview</Link> is on. Their own plan:{" "}
                      <strong>{entitlementLabel(own)}</strong>.
                    </p>
                  )}
                  {subscription?.status === "trialing" && own.source === "default" && subscription.trialEndsAt && (
                    <p>Their trial ended on {formatDate(subscription.trialEndsAt)}.</p>
                  )}
                  {subscription ? (
                    <p>
                      Set by {subscription.setBy} on {formatDate(subscription.setAt)}
                      {subscription.note && `: “${subscription.note}”`}
                    </p>
                  ) : (
                    <p>On Free since joining.</p>
                  )}
                </div>
                <PlanForm
                  plans={catalog.plans.filter((pl) => pl.key !== "free")}
                  current={
                    subscription
                      ? `${subscription.plan}:${subscription.status === "trialing" ? "trial" : "active"}`
                      : "free"
                  }
                  save={setProviderPlan.bind(null, provider.id)}
                />
              </Card>
              <ReviewPanel
                status={provider.status}
                note={provider.reviewNote}
                history={history}
                action={reviewProvider.bind(null, provider.id)}
                subjectLabel="provider"
                blockedReason={
                  deactivated
                    ? "Deactivated providers can’t be reviewed. Reactivate it under Account risk first."
                    : undefined
                }
              />
            </>
          }
        />
      </PageBody>
    </>
  );
}
