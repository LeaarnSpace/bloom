import { ActivityCard, Alert, ButtonLink, EmptyState, PageIntro, Pill, Section } from "@bloom/app-ui";
import { canPublish } from "@bloom/core";
import type { Metadata } from "next";
import Link from "next/link";
import { ShareButton } from "@/app/_components/ShareButton";
import { setListingPaused } from "@/app/actions/listings";
import { cardProps, listingStatus } from "@/lib/listing-view";
import { requireProvider } from "@/lib/session";
import { publicListingUrl } from "@/lib/site";
import { services } from "@/services";
import s from "./_components/listings.module.css";

export const metadata: Metadata = { title: "My listings" };

// Figma 439:9767 "My listings". Newest first.
export default async function MyListingsPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { user, provider } = await requireProvider();
  // Restricted accounts can pause a listing but not resume it (the layout says why).
  const canResume = canPublish(user);
  const { deleted } = await searchParams;
  const listings = (await services.listings.listByProvider(provider.id)).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );

  return (
    <>
      <Section tone="subtle" spacing="intro">
        <PageIntro
          eyebrow="LISTINGS"
          title="My listings"
          aside={
            <ButtonLink href="/listings/new">
              <span aria-hidden="true">＋&nbsp;&nbsp;</span>Add listing
            </ButtonLink>
          }
        />
      </Section>
      <Section spacing="content">
        {deleted && (
          <div className={s.flash}>
            <Alert tone="success" title="Listing deleted" />
          </div>
        )}
        {listings.length === 0 ? (
          <EmptyState
            title="No listings yet"
            action={<ButtonLink href="/listings/new">Add your first listing</ButtonLink>}
          >
            Add a programme so parents can find it, enquire and book a trial.
          </EmptyState>
        ) : (
          <ul className={s.grid}>
            {listings.map((l) => {
              const status = listingStatus(l);
              const live = l.status === "approved" && !l.pausedAt;
              return (
                <li key={l.id} className={s.item}>
                  <ActivityCard
                    {...cardProps(l)}
                    href={live ? publicListingUrl(l.id) : `/listings/${l.id}/preview`}
                    overlay={
                      live ? (
                        <ShareButton url={publicListingUrl(l.id)} title={l.title} className={s.share} />
                      ) : undefined
                    }
                  />
                  <div className={s.statusRow}>
                    <Pill tone={status.tone}>{status.label}</Pill>
                    <div className={s.rowActions}>
                      <Link href={`/listings/${l.id}/basics`}>
                        Edit<span className="visually-hidden"> {l.title}</span>
                      </Link>
                      <Link href={`/listings/${l.id}/preview`}>
                        Preview<span className="visually-hidden"> {l.title}</span>
                      </Link>
                      {l.status === "approved" && (!l.pausedAt || canResume) && (
                        <form action={setListingPaused.bind(null, l.id, !l.pausedAt)}>
                          <button type="submit">
                            {l.pausedAt ? "Resume" : "Pause"}
                            <span className="visually-hidden"> {l.title}</span>
                          </button>
                        </form>
                      )}
                      <Link href={`/listings/${l.id}/delete`} className={s.danger}>
                        Delete<span className="visually-hidden"> {l.title}</span>
                      </Link>
                    </div>
                  </div>
                  {l.status === "rejected" && l.reviewNote && (
                    <p className={s.note}>
                      <strong>Review note: </strong>
                      {l.reviewNote}
                    </p>
                  )}
                  {l.status === "pending" && (
                    <p className={s.note}>
                      We check every listing before parents see it, usually within one working day.
                    </p>
                  )}
                  {l.pausedAt && <p className={s.note}>Hidden from parents until you resume it.</p>}
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </>
  );
}
