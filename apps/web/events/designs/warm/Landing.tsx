import Image from "next/image";
import Link from "next/link";
import { addDays, type EventOccurrence } from "@bloom/core";
import { DatePicker } from "@/events/components/DatePicker";
import { AdView } from "@/events/components/AdView";
import { ScrollRow } from "@/events/components/ScrollRow";
import { adViewUrl, type ShownAd } from "@/events/lib/ads";
import { dayOfMonth, ordinalRange, weekdayShort, type DateGroup, type View } from "@/events/lib/dates";
import type { Listing } from "@/events/lib/listing";
import { href, toSearch, type ListingParams } from "@/events/lib/params";
import { EventCard } from "./EventCard";
import { Filters, FiltersButton } from "./Filters";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon, InfoIcon } from "./icons";
import { RoundupCard } from "./RoundupCard";
import { BloomSection, WarmPage } from "./Shell";
import noResults from "./images/no-results.png";
import s from "./landing.module.css";
import t from "./tokens.module.css";

// Warm What's on landing (Figma 1884:39347 this week, 1884:38320 this weekend,
// 1884:41399 this month, 1884:42422 results, 1884:40372 no results).

/** Occurrences per page ("Showing 9 Events", page numbers). */
export const WARM_LAYOUT = { pageSize: 10, spotlight: 3 };

const QUICK_VIEWS: { view: View; label: string }[] = [
  { view: "week", label: "This week" },
  { view: "weekends", label: "This weekend" },
  { view: "month", label: "This month" },
];

const DAYS_IN_STRIP = 14;

export function WarmLanding({
  params,
  listing,
  ad,
}: {
  params: ListingParams;
  listing: Listing;
  /** The sponsored ad for today, if any is live. */
  ad: ShownAd | null;
}) {
  return (
    <WarmPage search={params.text}>
      <Hero params={params} listing={listing} />
      <div className={`${t.container} ${s.body}`}>
        {/* Only for a search: a heading that came and went with each filter would shift the results. */}
        {params.text && <h2 className={s.resultsTitle}>Showing Results for “{params.text}”</h2>}
        <div className={s.columns}>
          <div className={s.filters}>
            <Filters params={params} />
          </div>
          <div className={s.results}>
            <DayStrip params={params} listing={listing} />
            <div className={s.toolbar}>
              <FiltersButton active={activeFilters(params)} />
            </div>
            {listing.total === 0 ? (
              <Empty listing={listing} ad={ad} />
            ) : (
              <Results params={params} listing={listing} ad={ad} />
            )}
          </div>
        </div>
      </div>
      <BloomSection />
    </WarmPage>
  );
}

function Hero({ params, listing }: { params: ListingParams; listing: Listing }) {
  const keep = toSearch({ ...params, view: "week", date: undefined, page: 1 }).slice(1);
  return (
    <section className={t.container}>
      <div className={s.hero}>
        <div className={s.heroCopy}>
          <p className={`${t.chip} ${s.heroChip}`}>What’s on</p>
          <h1 className={s.heroTitle}>
            Fun events for kids
            <br />
            <strong>{listing.plan.titleEnd}</strong>
          </h1>
          <p className={s.heroLead}>
            Discover events, shows, markets and outings around you. Find the details here, then head to the organiser’s
            site for tickets.
          </p>
          <div className={s.when}>
            <span className={t.label}>WHEN</span>
            <nav className={s.quick} aria-label="Dates">
              {QUICK_VIEWS.map(({ view, label }) => (
                <Link
                  key={view}
                  scroll={false}
                  href={href(params, { view, date: undefined })}
                  className={`${t.chip} ${s.quickChip}`}
                  aria-current={params.view === view && !params.date ? "page" : undefined}
                >
                  {label}
                </Link>
              ))}
            </nav>
            <span className={s.quickRule} aria-hidden />
            <DatePicker
              today={listing.today}
              selected={params.view === "date" ? listing.plan.from : undefined}
              eventDays={listing.eventDays}
              keep={keep}
              className={s.pick}
              classes={{ chip: t.chip, button: t.button }}
              label={
                <>
                  <CalendarIcon />
                  Choose a date
                </>
              }
            />
          </div>
        </div>
        <RoundupCard />
      </div>
    </section>
  );
}

// Today and the next two weeks; each day opens that day's events.
function DayStrip({ params, listing }: { params: ListingParams; listing: Listing }) {
  const current = params.view === "date" ? listing.plan.from : undefined;
  const days = Array.from({ length: DAYS_IN_STRIP }, (_, i) => addDays(listing.today, i));
  return (
    <nav aria-label="Days">
      <ScrollRow label="days" classes={{ root: s.strip, track: s.stripTrack, button: s.stripButton }}>
        {days.map((date) => (
          <Link
            key={date}
            scroll={false}
            href={href(params, { view: "date", date })}
            className={s.day}
            aria-current={date === current ? "date" : undefined}
          >
            <span className={s.dayName}>{weekdayShort(date)}</span>
            <span>{dayOfMonth(date)}</span>
          </Link>
        ))}
      </ScrollRow>
    </nav>
  );
}

function Results({ params, listing, ad }: { params: ListingParams; listing: Listing; ad: ShownAd | null }) {
  const shown = listing.groups.reduce((n, g) => n + g.occurrences.length, 0);
  const hot = listing.page === 1 ? listing.spotlight : [];
  return (
    <>
      {hot.length > 0 && <Hot occurrences={hot} />}
      {ad && <SponsoredAd ad={ad} />}
      {listing.groups.map(({ group, occurrences }) => (
        <section key={group.key} className={s.group} aria-labelledby={`warm-day-${group.key}`}>
          <h2 id={`warm-day-${group.key}`} className={s.groupTitle}>
            {groupTitle(group)}
          </h2>
          <div className={s.cards}>
            {occurrences.map((o) => (
              <EventCard key={`${o.event.id}-${o.date}`} occurrence={o} />
            ))}
          </div>
        </section>
      ))}
      <Pagination params={params} page={listing.page} pages={listing.pages} shown={shown + hot.length} />
    </>
  );
}

function Hot({ occurrences }: { occurrences: EventOccurrence[] }) {
  return (
    <section className={s.group} aria-labelledby="warm-hot">
      <h2 id="warm-hot" className={s.groupTitle}>
        <span className={s.hotMark} aria-hidden>
          🔥
        </span>
        Hot
      </h2>
      <div className={s.cards}>
        {occurrences.map((o) => (
          <EventCard key={`${o.event.id}-${o.date}`} occurrence={o} variant="hot" />
        ))}
      </div>
    </section>
  );
}

// Always labelled. rel="sponsored" tells search engines it's a paid link.
function SponsoredAd({ ad }: { ad: ShownAd }) {
  return (
    <aside className={s.ad} aria-label="Sponsored ad">
      <p className={s.adLabel}>
        <InfoIcon />
        Sponsored ad
      </p>
      <AdView viewUrl={adViewUrl(ad.id)}>
        <a href={ad.href} target="_blank" rel="sponsored noopener" className={s.adLink}>
          {/* Served from the database by our own route, so not next/image. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ad.imageSrc}
            srcSet={ad.imageSrcSet}
            sizes="(min-width: 90em) 55rem, (min-width: 64em) 60vw, 100vw"
            alt={ad.altText}
            width={882}
            height={437}
            className={s.adImage}
          />
        </a>
      </AdView>
    </aside>
  );
}

// "No Events found", then the ad and what's hot.
function Empty({ listing, ad }: { listing: Listing; ad: ShownAd | null }) {
  const hot = listing.spotlight.length > 0 ? listing.spotlight : (listing.empty?.popular ?? []);
  return (
    <>
      <div className={s.empty}>
        <Image src={noResults} alt="" className={s.emptyArt} sizes="20.75rem" loading="eager" />
        <h2 className={s.emptyTitle}>No Events found</h2>
        <p className={s.emptyText}>
          We couldn’t find any activities matching your search. Try adjusting your filters or exploring something
          different
        </p>
      </div>
      {ad && <SponsoredAd ad={ad} />}
      {hot.length > 0 && <Hot occurrences={hot} />}
    </>
  );
}

function Pagination({
  params,
  page,
  pages,
  shown,
}: {
  params: ListingParams;
  page: number;
  pages: number;
  shown: number;
}) {
  return (
    <nav className={s.pagination} aria-label="Pages">
      <p className={s.showing}>Showing {shown === 1 ? "1 Event" : `${shown} Events`}</p>
      {pages > 1 && (
        <div className={s.pages}>
          <PageLink params={params} page={page - 1} disabled={page === 1} label="Previous page">
            <ChevronLeftIcon />
          </PageLink>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link
              key={n}
              href={href(params, { page: n })}
              className={s.pageNumber}
              aria-current={n === page ? "page" : undefined}
              aria-label={`Page ${n}`}
            >
              {n}
            </Link>
          ))}
          <PageLink params={params} page={page + 1} disabled={page === pages} label="Next page">
            <ChevronRightIcon />
          </PageLink>
        </div>
      )}
    </nav>
  );
}

function PageLink({
  params,
  page,
  disabled,
  label,
  children,
}: {
  params: ListingParams;
  page: number;
  disabled: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return disabled ? (
    <span className={s.pageArrow} aria-hidden>
      {children}
    </span>
  ) : (
    <Link href={href(params, { page })} className={s.pageArrow} aria-label={label}>
      {children}
    </Link>
  );
}

/** As drawn: "This week", "Next week", then "24th-30th of November". */
function groupTitle(group: DateGroup): string {
  return group.range && !group.relative ? ordinalRange(group.from, group.to) : group.title;
}

const activeFilters = (p: ListingParams) =>
  p.ageBands.length +
  p.categories.length +
  p.states.length +
  p.areas.length +
  Number(p.priceMin !== undefined || p.priceMax !== undefined);
