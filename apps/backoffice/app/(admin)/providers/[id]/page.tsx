import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { entitlementFor, entitlementLabel, type Listing, type Provider, type StoredFile } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { firstParam, queueOrder } from "@/lib/data";
import { formatDate, formatDateTime } from "@/lib/format";
import { parseStatus, STATUS_LABELS } from "@/lib/review";
import { services } from "@/services";
import {
  ButtonLink,
  Card,
  CardHeader,
  ConfirmDialog,
  DataTable,
  DescriptionList,
  EmptyState,
  Notice,
  PageBody,
  PageHeader,
  SplitLayout,
  StatusBadge,
  type Description,
} from "@/ui";
import { ReviewPanel } from "../../_components/ReviewPanel";
import { deleteProvider, reviewProvider, setProviderPlan } from "../actions";
import { PlanForm } from "./PlanPanel";
import planStyles from "./plan.module.css";
import s from "../../lists.module.css";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireAdmin();
  const provider = await services.providers.getById((await params).id);
  return { title: `${provider?.name ?? "Provider"} · Bloom back office` };
}

// Opens through the admin-only file route; never a public URL.
function FileLink({ file }: { file: StoredFile }) {
  const kb = Math.max(1, Math.round(file.size / 1024));
  return (
    <span className={s.primary}>
      <a href={`/files/${file.key.split("/").map(encodeURIComponent).join("/")}`} target="_blank" rel="noopener">
        {file.name}
      </a>
      <span className={s.muted}>
        {kb.toLocaleString("en-NG")} KB · uploaded {formatDate(file.uploadedAt)}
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
  const [provider, listings, history, pending, catalog, subscription] = await Promise.all([
    services.providers.getById(id),
    services.listings.listByProvider(id),
    services.reviewLog.history("provider", id),
    services.providers.listByStatus("pending"),
    services.plans.catalog(),
    services.plans.subscription(id),
  ]);
  if (!provider) notFound();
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
          </>
        }
        title={provider.name}
        description={`Joined ${formatDateTime(provider.createdAt)} · ${[provider.area, provider.city].filter(Boolean).join(", ")}`}
        actions={
          <>
            <ButtonLink href={`/listings/new?provider=${encodeURIComponent(provider.id)}`} variant="secondary">
              Add listing
            </ButtonLink>
            <ButtonLink href={`/providers/${encodeURIComponent(provider.id)}/edit`} variant="secondary">
              Edit
            </ButtonLink>
            <ConfirmDialog
              triggerLabel="Delete provider"
              title={`Delete ${provider.name}?`}
              confirmLabel="Delete provider and listings"
              action={deleteProvider.bind(null, provider.id)}
            >
              This removes the provider and{" "}
              {listings.length === 1 ? "their 1 listing" : `all ${listings.length} of their listings`} from Bloom. It
              can’t be undone. To keep them off Bloom without deleting anything, reject them instead.
            </ConfirmDialog>
          </>
        }
      />
      <PageBody>
        {saved && <Notice tone="success">Profile saved.</Notice>}
        {decided && (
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
              />
            </>
          }
        />
      </PageBody>
    </>
  );
}
