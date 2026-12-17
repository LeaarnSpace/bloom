import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { listingCategories, missingListingSteps, firstParam, LISTING_STEP_LABELS } from "@bloom/core";
import { requireAdmin } from "@/lib/auth";
import { queueOrder } from "@/lib/data";
import { formatDateTime, formatMoney } from "@/lib/format";
import { parseStatus } from "@/lib/review";
import { services } from "@/services";
import {
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  ConfirmDialog,
  DescriptionList,
  Notice,
  PageBody,
  PageHeader,
  SplitLayout,
  StatusBadge,
} from "@/ui";
import { ReviewPanel } from "../../_components/ReviewPanel";
import { deleteListing, reviewListing } from "../actions";
import { ListingPreview } from "../ListingPreview";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// Read once per request: the title and the page share it.
const getListing = cache((id: string) => services.listings.getById(id));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireAdmin();
  const listing = await getListing((await params).id);
  return { title: `${listing?.title ?? "Listing"} · Bloom back office` };
}

const STATUS_SENTENCE: Record<string, string> = {
  draft: "It is a draft, so only the provider can see it.",
  pending: "It is waiting for review.",
  approved: "It is approved and public.",
  rejected: "It is rejected.",
};

export default async function ListingPage({ params, searchParams }: Props) {
  await requireAdmin();
  const { id } = await params;
  const query = await searchParams;
  const decided = parseStatus(firstParam(query.decided));
  const saved = firstParam(query.saved) === "1";
  const [listing, history] = await Promise.all([getListing(id), services.reviewLog.history("listing", id)]);
  if (!listing) notFound();
  // The queue is only read for the "review next" link after a decision, which
  // a deactivated provider's listing can't get.
  const [provider, pending] = await Promise.all([
    services.providers.getById(listing.providerId),
    decided ? services.listings.listByStatus("pending") : [],
  ]);
  const closed = !!provider?.deletedAt;
  const next = closed ? undefined : queueOrder(pending, (l) => l.updatedAt).find((l) => l.id !== id);
  const missing = missingListingSteps(listing);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/listings">Listings</Link> <span aria-hidden="true">·</span>{" "}
            <StatusBadge status={listing.status} />
            {listing.pausedAt && <Badge tone="purple">Paused</Badge>}
          </>
        }
        title={listing.title}
        description={
          <>
            {provider ? (
              <Link href={`/providers/${encodeURIComponent(provider.id)}`}>{provider.name}</Link>
            ) : (
              "Unknown provider"
            )}{" "}
            · updated {formatDateTime(listing.updatedAt)}
          </>
        }
        actions={
          <>
            {!closed && (
              <ButtonLink href={`/listings/${encodeURIComponent(listing.id)}/edit`} variant="secondary">
                Edit listing
              </ButtonLink>
            )}
            <ConfirmDialog
              triggerLabel="Delete listing"
              title={`Delete “${listing.title}”?`}
              confirmLabel="Delete listing"
              action={deleteListing.bind(null, listing.id)}
            >
              It disappears from Bloom and from the provider’s account. This can’t be undone. To hide it for a while
              instead, the provider can pause it.
            </ConfirmDialog>
          </>
        }
      />
      <PageBody>
        {saved && <Notice tone="success">Listing saved. {STATUS_SENTENCE[listing.status]}</Notice>}
        {decided && !closed && (
          <Notice tone="success">
            Listing {decided}.{" "}
            {next ? (
              <Link href={`/listings/${encodeURIComponent(next.id)}`}>Review next pending listing: {next.title} →</Link>
            ) : (
              "No other listings are waiting."
            )}
          </Notice>
        )}
        {listing.status === "draft" && (
          <Notice>This is a draft. It can be reviewed once the provider submits it.</Notice>
        )}
        {missing.length > 0 && listing.status !== "draft" && (
          <Notice tone="error">
            Incomplete: {missing.map((m) => LISTING_STEP_LABELS[m]).join(", ")}. It can’t be approved until these are
            filled in.
          </Notice>
        )}
        {closed && (
          <Notice>
            {provider.name} is deactivated, so this listing is off Bloom and can’t be edited or reviewed until the
            provider is reactivated.
          </Notice>
        )}
        {provider && !closed && provider.status !== "approved" && (
          <Notice>
            {provider.name} isn’t approved yet. Parents won’t see their listings until the provider is approved.
          </Notice>
        )}
        <SplitLayout
          main={
            <>
              <ListingPreview listing={listing} provider={provider} />
              <Card aria-labelledby="details">
                <CardHeader id="details" eyebrow="Record" title="Details" />
                <DescriptionList
                  items={[
                    { term: "Categories", detail: listingCategories(listing).join(", ") },
                    { term: "Group size", detail: listing.groupSize ?? "Not set" },
                    { term: "Price", detail: formatMoney(listing.price) },
                    { term: "Address", detail: listing.address ?? "Not set" },
                    {
                      term: "Location",
                      detail: `${listing.location.lat.toFixed(4)}, ${listing.location.lng.toFixed(4)}`,
                    },
                    { term: "Programme page", detail: listing.websiteUrl ?? "Provider’s website" },
                    {
                      term: "Included",
                      detail: listing.inclusions?.length ? listing.inclusions.join(", ") : "Not set",
                    },
                    {
                      term: "Extra costs",
                      detail: listing.extraCosts?.length
                        ? listing.extraCosts.map((c) => `${c.label} (${formatMoney(c.amount)})`).join(", ")
                        : "None",
                    },
                    {
                      term: "Rating",
                      detail: listing.rating
                        ? `${listing.rating.average.toFixed(1)} from ${listing.rating.count} reviews`
                        : "No reviews yet",
                    },
                    { term: "Created", detail: formatDateTime(listing.createdAt) },
                    { term: "Last updated", detail: formatDateTime(listing.updatedAt) },
                    { term: "Price list", detail: listing.priceList?.name ?? "None" },
                  ]}
                />
              </Card>
            </>
          }
          side={
            <ReviewPanel
              status={listing.status}
              note={listing.reviewNote}
              history={history}
              action={reviewListing.bind(null, listing.id)}
              subjectLabel="provider"
              blockedReason={
                closed
                  ? "The provider is deactivated. Reactivate the provider first."
                  : listing.status === "draft"
                    ? "Drafts can’t be reviewed until the provider submits them."
                    : undefined
              }
            />
          }
        />
      </PageBody>
    </>
  );
}
