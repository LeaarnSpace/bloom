"use client";

import { DayStrip, QuickViews } from "@/events/components/BrowseNav";
import busy from "@/events/components/busy.module.css";
import { DatePicker } from "@/events/components/DatePicker";
import a11y from "@/events/components/a11y.module.css";
import { CloseIcon, DoneIcon, SearchIcon, ShareIcon } from "@/events/components/icons";
import { ListingLink } from "@/events/components/ListingLink";
import { SearchForm } from "@/events/components/SearchForm";
import { LoadMore } from "@/events/components/LoadMore";
import { SharePeriod } from "@/events/components/SharePeriod";
import { SortMenu } from "@/events/components/SortMenu";
import { SponsoredAd } from "@/events/components/SponsoredAd";
import { useListing, type ListingSeed } from "@/events/components/useListing";
import type { ShownAd } from "@/events/lib/ad-urls";
import { BROWSE_COPY, emptyCopy, LAYOUTS, viewLabel } from "@/events/lib/browse";
import { DEFAULT_VIEW } from "@/events/lib/dates";
import { clearFiltersHref, plural, stateOf, type Listing, type ResultGroup } from "@/events/lib/listing";
import { activeChips, activeFilterCount, href, toSearch, type ListingParams } from "@/events/lib/params";
import { withBase } from "@/events/lib/paths";
import { EventCard } from "./EventCard";
import { Filters, FiltersButton } from "./Filters";
import s from "./landing.module.css";
import { RoundupForm } from "./RoundupForm";
import t from "./tokens.module.css";

// The clean What's on page below the header. The server draws the first view;
// every other date and filter view is worked out in the browser (useListing). Figma:
// "Bloom Whats on Homepage A" (1638:30282) and its date views: weekends
// (1847:34955), this month (1847:35629), pick a date (1847:36615), no results
// (1847:37362) and search results (1904:33154).

const DAYS_IN_STRIP = 15;

export function CleanBrowse({
  seed,
  ad,
  listEvent,
}: {
  seed: ListingSeed;
  /** The sponsored ad for today, if any is live. */
  ad: ShownAd | null;
  /** Where "List an event" goes (an email to Bloom), read on the server. */
  listEvent?: string;
}) {
  const { params, listing, groups, more, busy: working } = useListing(seed, LAYOUTS.clean);
  return (
    <>
      <EventsHero params={params} listing={listing} />
      <DayStrip
        params={params}
        listing={listing}
        days={DAYS_IN_STRIP}
        todayCurrent
        todayWeekday
        classes={{
          nav: s.strip,
          inner: t.container,
          row: s.stripRow,
          track: s.stripTrack,
          button: s.stripButton,
          fade: s.stripFade,
          day: s.day,
          dayName: s.dayName,
          dayNumber: s.dayNumber,
        }}
      />
      <section className={s.results} aria-label="Events">
        {/* Only for a search: a heading that came and went with each filter would shift the results. */}
        {params.text && <SearchHeading params={params} listing={listing} />}
        <div className={`${t.container} ${s.columns}`}>
          <Filters params={params} places={listing.places} listEvent={listEvent} />
          <Results params={params} listing={listing} groups={groups} more={more} ad={ad} busy={working} />
        </div>
      </section>
    </>
  );
}

function EventsHero({ params, listing }: { params: ListingParams; listing: Listing }) {
  const keep = toSearch({ ...params, view: DEFAULT_VIEW, date: undefined }).slice(1);
  return (
    // Phones leave the hero out while searching (1905:33311).
    <section className={s.hero} data-searching={params.text ? "" : undefined}>
      <div className={`${t.container} ${s.heroColumns}`}>
        <div className={s.heroCopy}>
          <p className={t.eyebrow}>{BROWSE_COPY.eyebrow.toUpperCase()}</p>
          <h1 className={s.heroTitle}>
            {BROWSE_COPY.titleStart}
            <br className={s.titleBreak} /> <strong>{listing.plan.titleEnd}</strong>
          </h1>
          <p className={s.heroLead}>{BROWSE_COPY.lead}</p>
          <div className={s.quickRow}>
            <QuickViews
              params={params}
              mark={<DoneIcon className={s.check} />}
              classes={{ root: s.segmented, link: s.segment }}
            />
            <div className={s.pickRow}>
              <DatePicker
                today={listing.today}
                selected={params.view === "date" ? listing.plan.from : undefined}
                eventDays={listing.eventDays}
                keep={keep}
                className={s.pick}
                classes={{ chip: t.chip, button: t.button }}
                label={
                  <>
                    <DoneIcon className={s.check} />
                    <span className={s.pickIcon}>▦&nbsp;&nbsp;</span>
                    Pick a date
                  </>
                }
              />
              <SharePeriod params={params} today={listing.today} className={s.share} icon={<ShareIcon />} />
            </div>
          </div>
          <p className={s.count}>
            {listing.rangeText}&nbsp;&nbsp;·&nbsp;&nbsp;{plural(listing.total)}
          </p>
        </div>
        <RoundupForm variant="card" />
      </div>
    </section>
  );
}

function SearchHeading({ params, listing }: { params: ListingParams; listing: Listing }) {
  return (
    <div className={`${t.container} ${s.searchHeading}`}>
      {/* Phones: the search, ready to change (1905:33311). */}
      <SearchForm className={s.searchField}>
        <SearchIcon />
        <label className={a11y.visuallyHidden} htmlFor="results-search">
          Search events
        </label>
        <input id="results-search" name="q" type="search" defaultValue={params.text} autoComplete="off" />
      </SearchForm>
      <p className={t.eyebrow}>SEARCH RESULTS</p>
      <h2 className={s.searchTitle}>Results for “{params.text}”</h2>
      <p className={s.searchLead}>
        {listing.total === 1 ? "1 event matches" : `${listing.total} events match`} your search.
      </p>
    </div>
  );
}

function Results({
  params,
  listing,
  groups,
  more,
  ad,
  busy: working,
}: {
  params: ListingParams;
  listing: Listing;
  /** The results shown so far. */
  groups: ResultGroup[];
  /** Shows the next few; missing once all are shown. */
  more?: () => void;
  ad: ShownAd | null;
  /** New results are on their way. */
  busy: boolean;
}) {
  // The search term is in the page title, so it isn't a chip.
  const chips = activeChips({ ...params, text: undefined }, viewLabel(params, listing));
  return (
    <div className={`${s.resultsColumn} ${working ? busy.busy : ""}`} aria-busy={working || undefined}>
      <div className={s.toolbar}>
        {chips.length > 0 && (
          <ul className={s.chips} aria-label="Active filters">
            {chips.map((chip) => (
              <li key={chip.label}>
                <ListingLink href={chip.remove} className={s.filterChip} aria-label={`Remove ${chip.label}`}>
                  {chip.label}
                  <CloseIcon />
                </ListingLink>
              </li>
            ))}
            <li>
              <ListingLink href={clearFiltersHref(params)} className={s.clearAll}>
                Clear all
              </ListingLink>
            </li>
          </ul>
        )}
        <div className={s.toolbarButtons}>
          <FiltersButton active={activeFilterCount(params)} />
          <SortMenu params={params} classes={{ form: s.sortForm, label: s.sort }} />
        </div>
      </div>

      {listing.spotlight.length > 0 && (
        <section className={s.group} aria-labelledby="spotlight">
          <h2 id="spotlight" className={`${s.groupTitle} ${s.spotlightTitle}`}>
            Spotlight
          </h2>
          {listing.spotlight.map((o) => (
            <EventCard key={`${o.event.id}-${o.date}`} occurrence={o} spotlight />
          ))}
        </section>
      )}

      {/* Right under the Spotlight cards (first in the list when there are none;
          with no results and no Spotlight, under "Popular" instead, as in warm). */}
      {ad && (listing.spotlight.length > 0 || listing.total > 0) && <SponsoredAd ad={ad} />}

      {groups.map(({ group, occurrences }) => (
        <section key={group.key} className={s.group} aria-labelledby={`day-${group.key}`}>
          <h2 id={`day-${group.key}`} className={s.groupTitle}>
            {group.title}
            {group.range && <span className={s.groupRange}>{group.range}</span>}
          </h2>
          {occurrences.map((o) => (
            <EventCard key={`${o.event.id}-${o.date}`} occurrence={o} />
          ))}
        </section>
      ))}

      {more && <LoadMore onMore={more} />}

      {listing.total === 0 && <Empty params={params} listing={listing} ad={listing.spotlight.length > 0 ? null : ad} />}

      {!more && listing.total > 0 && listing.plan.next && (
        <div className={s.more}>
          <ListingLink
            href={href(params, { view: listing.plan.next.view, date: listing.plan.next.from })}
            className={`${t.buttonSecondary} ${s.moreButton}`}
          >
            {listing.plan.next.label}
          </ListingLink>
        </div>
      )}
    </div>
  );
}

function Empty({ params, listing, ad }: { params: ListingParams; listing: Listing; ad: ShownAd | null }) {
  const when = listing.plan.titleEnd;
  const { title, lead, filtered } = emptyCopy(params, listing);
  return (
    <>
      <section className={s.empty} aria-labelledby="empty-title">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={withBase("/empty-state.png")} alt="" width={206} height={176} className={s.emptyArt} />
        {/* Phones draw a round search mark instead (1947:33447). */}
        <span className={s.emptyMark} aria-hidden>
          <SearchIcon />
        </span>
        <h2 id="empty-title" className={s.emptyTitle}>
          {title}
        </h2>
        <p className={s.emptyLead}>{lead}</p>
        <div className={s.emptyActions}>
          {filtered && (
            <ListingLink href={clearFiltersHref(params)} className={t.button}>
              Clear all filters
            </ListingLink>
          )}
          {params.view !== "month" && (
            <ListingLink href={href(params, { view: "month", date: undefined })} className={t.buttonSecondary}>
              Show this month
            </ListingLink>
          )}
        </div>
        {listing.empty && listing.empty.suggestions.length > 0 && (
          <>
            <hr className={s.emptyRule} />
            <ul className={s.suggestions} aria-label="Suggestions">
              {listing.empty.suggestions.map((sg) => (
                <li key={sg.label}>
                  <ListingLink href={sg.href} className={`${t.chip} ${s.suggestion}`}>
                    {sg.label}
                  </ListingLink>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {listing.empty && listing.empty.popular.length > 0 && (
        <section className={s.group} aria-labelledby="popular">
          <h2 id="popular" className={s.groupTitle}>
            Popular {when} in {stateOf(params, listing.places)}
          </h2>
          {listing.empty.popular.map((o) => (
            <EventCard key={`${o.event.id}-${o.date}`} occurrence={o} />
          ))}
        </section>
      )}
      {ad && <SponsoredAd ad={ad} />}
    </>
  );
}
