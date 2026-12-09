import type { Metadata } from "next";
import { entitlementLabel, type Provider } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { allListings, allProviders, countBy, countByStatus, firstParam, matchesQuery, queueOrder } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { entitlements } from "@/lib/plans";
import { parseStatus, REVIEW_STATUSES, STATUS_LABELS } from "@/lib/review";
import {
  DataTable,
  EmptyState,
  FilterTabs,
  Notice,
  PageBody,
  PageHeader,
  RowTitle,
  SearchForm,
  StatusBadge,
  type Column,
} from "@/ui";

export const metadata: Metadata = { title: "Providers · Bloom back office" };

type Params = Record<string, string | string[] | undefined>;

// Providers queue from when they sent their details for checks.
const submittedAt = (p: Provider) => p.verificationSubmittedAt ?? p.createdAt;

// ?status= pending (default, the approval queue) | approved | rejected | all; ?q= search.
export default async function ProvidersPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const rawStatus = firstParam(params.status);
  const status = rawStatus === "all" ? "all" : (parseStatus(rawStatus) ?? "pending");
  const q = firstParam(params.q)?.trim() || undefined;
  const deleted = firstParam(params.deleted);

  const [providers, listings, plans] = await Promise.all([allProviders(), allListings(), entitlements()]);
  const listingCounts = countBy(listings, (l) => l.providerId);
  const searched = providers.filter((p) => matchesQuery(q, [p.name, p.slug, p.city, p.phone, p.description]));
  const counts = countByStatus(searched);
  const filtered = status === "all" ? searched : searched.filter((p) => p.status === status);
  // The queue is oldest first; other views newest first.
  const shown = status === "pending" ? queueOrder(filtered, submittedAt) : filtered;

  const href = (st: string) => `/providers?${new URLSearchParams({ status: st, ...(q ? { q } : {}) })}`;
  const columns: Column<Provider>[] = [
    {
      header: "Provider",
      cell: (p) => <RowTitle href={`/providers/${encodeURIComponent(p.id)}`} title={p.name} subtitle={`/${p.slug}`} />,
    },
    { header: "City", cell: (p) => p.city },
    { header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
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
          tabs={[...REVIEW_STATUSES, "all" as const].map((st) => ({
            href: href(st),
            label: st === "all" ? "All" : STATUS_LABELS[st],
            count: counts[st] ?? 0,
            current: st === status,
          }))}
        />
      </PageHeader>
      <PageBody>
        {deleted && <Notice tone="success">Deleted “{deleted}” and their listings.</Notice>}
        <SearchForm label="Search providers" placeholder="Name, city or phone" defaultValue={q} keep={{ status }} />
        {shown.length === 0 ? (
          <EmptyState
            title={
              q
                ? "No providers match your search"
                : status === "pending"
                  ? "No providers waiting for approval"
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
            caption={`${status === "all" ? "All" : STATUS_LABELS[status]} providers${q ? ` matching “${q}”` : ""}, ${shown.length} shown`}
            columns={columns}
            rows={shown}
            rowKey={(p) => p.id}
            rowHref={(p) => `/providers/${encodeURIComponent(p.id)}`}
          />
        )}
      </PageBody>
    </>
  );
}
