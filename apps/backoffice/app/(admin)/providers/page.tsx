import type { Metadata } from "next";
import { entitlementLabel, type Account, type Provider, firstParam } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { allListings, allProviders, countBy, countByStatus, matchesQuery, queueOrder } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { entitlements } from "@/lib/plans";
import { parseStatus, REVIEW_STATUSES, STATUS_LABELS } from "@/lib/review";
import { services } from "@/services";
import {
  Badge,
  DataTable,
  EmptyState,
  FilterTabs,
  PageBody,
  PageHeader,
  RiskBadge,
  RowTitle,
  SearchForm,
  StatusBadge,
  type Column,
} from "@/ui";
import { RetentionCard } from "./RetentionCard";

export const metadata: Metadata = { title: "Providers · Bloom back office" };

type Params = Record<string, string | string[] | undefined>;

// Providers queue from when they sent their details for checks.
const submittedAt = (p: Provider) => p.verificationSubmittedAt ?? p.createdAt;

// A provider row with its sign-in account (for risk flags and deactivated details).
type Row = Provider & { account?: Account };

const withAccounts = (providers: Provider[], accounts: Account[]): Row[] =>
  providers.map((p) => ({ ...p, account: accounts.find((a) => a.providerId === p.id) }));

const deletedBy = (who?: string) => (who === "self" ? "Provider" : (who ?? "Staff"));

// ?status= pending (default, the approval queue) | approved | rejected | all |
// deactivated (deleted accounts, kept on record); ?q= search.
export default async function ProvidersPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const rawStatus = firstParam(params.status);
  const status = rawStatus === "all" || rawStatus === "deactivated" ? rawStatus : (parseStatus(rawStatus) ?? "pending");
  const q = firstParam(params.q)?.trim() || undefined;

  const [active, deactivated, flagged, closedAccounts, listings, plans, retentionDays] = await Promise.all([
    allProviders(),
    services.providers.listDeactivated(),
    services.accounts.listFlagged(),
    services.accounts.listDeactivated(),
    allListings(),
    entitlements(),
    services.accounts.retentionDays(),
  ]);
  const listingCounts = countBy(listings, (l) => l.providerId);
  const search = (rows: Row[]) =>
    rows.filter((p) =>
      matchesQuery(q, [p.name, p.slug, p.city, p.phone, p.description, p.account?.email, p.account?.originalEmail]),
    );
  const searched = search(withAccounts(active, flagged));
  const searchedDeactivated = search(withAccounts(deactivated, closedAccounts));
  const counts: Record<string, number> = { ...countByStatus(searched), deactivated: searchedDeactivated.length };
  const filtered =
    status === "all"
      ? searched
      : status === "deactivated"
        ? searchedDeactivated
        : searched.filter((p) => p.status === status);
  // The queue is oldest first; other views newest first.
  const shown = status === "pending" ? queueOrder(filtered, submittedAt) : filtered;
  const risk = (p: Row) => p.account && p.account.riskStatus !== "CLEAR" && <RiskBadge status={p.account.riskStatus} />;

  const href = (st: string) => `/providers?${new URLSearchParams({ status: st, ...(q ? { q } : {}) })}`;
  const title: Column<Row> = {
    header: "Provider",
    cell: (p) => <RowTitle href={`/providers/${encodeURIComponent(p.id)}`} title={p.name} subtitle={`/${p.slug}`} />,
  };
  const deactivatedColumns: Column<Row>[] = [
    title,
    { header: "Email", cell: (p) => p.account?.originalEmail ?? p.account?.email ?? "None" },
    { header: "Risk", cell: (p) => (p.account ? <RiskBadge status={p.account.riskStatus} /> : "None") },
    { header: "Deactivated", cell: (p) => formatDate(p.deletedAt!) },
    { header: "By", cell: (p) => deletedBy(p.account?.deletedBy) },
    { header: "Reason", cell: (p) => p.account?.deletionReason ?? "Not given" },
    { header: "Details", cell: (p) => (p.account?.anonymisedAt ? <Badge>Removed</Badge> : "Kept") },
  ];
  const columns: Column<Row>[] = [
    title,
    { header: "City", cell: (p) => p.city },
    {
      header: "Status",
      cell: (p) => (
        <>
          <StatusBadge status={p.status} /> {risk(p)}
        </>
      ),
    },
    { header: "Plan", cell: (p) => entitlementLabel(plans.of(p.id)) },
    { header: "Listings", cell: (p) => listingCounts[p.id] ?? 0, align: "end" },
    { header: "Joined", cell: (p) => formatDate(p.createdAt) },
    {
      header: "Sent for checks",
      cell: (p) => (p.verificationSubmittedAt ? formatDate(p.verificationSubmittedAt) : "Not yet"),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Providers"
        title="Providers"
        description="Approve new providers before their profile and listings go public."
      >
        <FilterTabs
          label="Filter by status"
          tabs={[...REVIEW_STATUSES, "all" as const, "deactivated" as const].map((st) => ({
            href: href(st),
            label: st === "all" ? "All" : st === "deactivated" ? "Deactivated" : STATUS_LABELS[st],
            count: counts[st] ?? 0,
            current: st === status,
          }))}
        />
      </PageHeader>
      <PageBody>
        {status === "deactivated" && <RetentionCard days={retentionDays} />}
        <SearchForm
          label="Search providers"
          placeholder={
            status === "deactivated" ? "Name or email (including the original email)" : "Name, city or phone"
          }
          defaultValue={q}
          keep={{ status }}
        />
        {shown.length === 0 ? (
          <EmptyState
            title={
              q
                ? "No providers match your search"
                : status === "pending"
                  ? "No providers waiting for approval"
                  : status === "deactivated"
                    ? "No deactivated accounts"
                    : "No providers here yet"
            }
          >
            {q
              ? "Try another name, city or phone number."
              : status === "pending"
                ? "New sign-ups will appear here."
                : undefined}
          </EmptyState>
        ) : (
          <DataTable
            caption={`${status === "all" ? "All" : status === "deactivated" ? "Deactivated" : STATUS_LABELS[status]} providers${q ? ` matching “${q}”` : ""}, ${shown.length} shown`}
            columns={status === "deactivated" ? deactivatedColumns : columns}
            rows={shown}
            rowKey={(p) => p.id}
            rowHref={(p) => `/providers/${encodeURIComponent(p.id)}`}
          />
        )}
      </PageBody>
    </>
  );
}
