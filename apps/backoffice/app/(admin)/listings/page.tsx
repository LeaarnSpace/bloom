import type { Metadata } from "next";
import Link from "next/link";
import { categoryShortName, firstParam, listingCategories, type Listing } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { allListings, allProviders, countByStatus, matchesQuery, queueOrder } from "@/lib/data";
import { adminFileUrl } from "@/lib/files";
import { formatDate, formatMoney } from "@/lib/format";
import { LISTING_STATUS_TABS, parseListingStatus, STATUS_LABELS } from "@/lib/review";
import { Badge, ButtonLink, RowTitle, StatusBadge, type Column } from "@/ui";
import { ListPage } from "../_components/ListPage";
import s from "../lists.module.css";

export const metadata: Metadata = { title: "Listings · Bloom back office" };

type Params = Record<string, string | string[] | undefined>;

// The card's (first) category, plus how many more it is listed in.
// A linked image, else the uploaded cover.
function thumbnail(l: Listing): string | undefined {
  return l.imageUrl || (l.cover && adminFileUrl(l.cover, 80));
}

function categoryLabel(l: Listing): string {
  const [first = "", ...more] = listingCategories(l);
  return more.length ? `${categoryShortName(first)} +${more.length}` : categoryShortName(first);
}

// ?status= pending (default, the approval queue) | approved | rejected | draft | all; ?q= search.
export default async function ListingsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const rawStatus = firstParam(params.status);
  const status = rawStatus === "all" ? "all" : (parseListingStatus(rawStatus) ?? "pending");
  const deleted = firstParam(params.deleted);
  const q = firstParam(params.q)?.trim() || undefined;

  const [listings, providers] = await Promise.all([allListings(), allProviders()]);
  const providerById = new Map(providers.map((p) => [p.id, p]));
  const searched = listings.filter((l) =>
    matchesQuery(q, [l.title, l.description, ...listingCategories(l), l.city, providerById.get(l.providerId)?.name]),
  );
  const counts = countByStatus(searched);
  const filtered = status === "all" ? searched : searched.filter((l) => l.status === status);
  // The queue is oldest first; other views newest first.
  const shown = status === "pending" ? queueOrder(filtered, (l) => l.updatedAt) : filtered;

  const href = (st: string) => `/listings?${new URLSearchParams({ status: st, ...(q ? { q } : {}) })}`;
  const columns: Column<Listing>[] = [
    {
      header: "Listing",
      cell: (l) => (
        <RowTitle
          href={`/listings/${encodeURIComponent(l.id)}`}
          title={l.title}
          subtitle={`${categoryLabel(l)} · ${l.city}`}
          imageSrc={thumbnail(l)}
          shape="square"
        />
      ),
    },
    {
      header: "Provider",
      cell: (l) => {
        const p = providerById.get(l.providerId);
        return p ? <Link href={`/providers/${encodeURIComponent(p.id)}`}>{p.name}</Link> : "Unknown";
      },
    },
    {
      header: "Status",
      cell: (l) => (
        <span className={s.links}>
          <StatusBadge status={l.status} />
          {l.pausedAt && <Badge tone="purple">Paused</Badge>}
        </span>
      ),
    },
    { header: "Price", cell: (l) => formatMoney(l.price) },
    { header: "Updated", cell: (l) => formatDate(l.updatedAt) },
    {
      header: "Actions",
      cell: (l) => (
        <span className={s.links}>
          <Link href={`/listings/${encodeURIComponent(l.id)}`}>{l.status === "pending" ? "Review" : "View"}</Link>
          <Link href={`/listings/${encodeURIComponent(l.id)}/edit`}>Edit</Link>
        </span>
      ),
    },
  ];

  return (
    <ListPage
      eyebrow="Listings"
      title="Listings"
      description="New listings and every edit wait here until approved. Only approved listings are public."
      actions={<ButtonLink href="/listings/new">+ Add listing</ButtonLink>}
      views={[...LISTING_STATUS_TABS, "all" as const]}
      view={status}
      viewLabel={(st) => (st === "all" ? "All" : STATUS_LABELS[st])}
      viewCount={(st) => counts[st] ?? 0}
      viewHref={href}
      deleted={deleted}
      searchLabel="Search listings"
      searchPlaceholder="Title, category, city or provider"
      q={q}
      keep={{ status }}
      emptyTitle={
        q
          ? "No listings match your search"
          : status === "pending"
            ? "No listings waiting for review"
            : "No listings here yet"
      }
      emptyText={
        q ? "Try another word." : status === "pending" ? "New listings and edits will appear here." : undefined
      }
      noun="listings"
      columns={columns}
      rows={shown}
      rowKey={(l) => l.id}
      rowHref={(l) => `/listings/${encodeURIComponent(l.id)}`}
    />
  );
}
