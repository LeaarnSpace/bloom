"use client";

import { addDays, type BloomEvent, type LocalDate } from "@bloom/core";
import { DatePicker } from "@/events/components/DatePicker";
import { FilterForm } from "@/events/components/FilterForm";
import { CloseIcon } from "@/events/components/icons";
import { ListingLink } from "@/events/components/ListingLink";
import { LoadMore } from "@/events/components/LoadMore";
import { ScrollRow } from "@/events/components/ScrollRow";
import { SponsoredAd } from "@/events/components/SponsoredAd";
import { useListing } from "@/events/components/useListing";
import type { ShownAd } from "@/events/lib/ad-urls";
import { dayOfMonth, DEFAULT_VIEW, weekdayShort, type View } from "@/events/lib/dates";
import {
  clearFiltersHref,
  plural,
  stateOf,
  type Listing,
  type ListingLayout,
  type ResultGroup,
} from "@/events/lib/listing";
import { activeChips, hasFilters, href, SORTS, toSearch, type ListingParams } from "@/events/lib/params";
import { withBase } from "@/events/lib/paths";
import { EventCard } from "./EventCard";
import { Filters, FiltersButton } from "./Filters";
import s from "./landing.module.css";
import { RoundupForm } from "./RoundupForm";
import t from "./tokens.module.css";

// The clean What's on page below the header, worked out in the browser from
// the upcoming events, so every date and filter change is instant. Figma:
// "Bloom Whats on Homepage A" (1638:30282) and its date views: weekends
// (1847:34955), this month (1847:35629), pick a date (1847:36615), no results
// (1847:37362) and search results (1904:33154).

const QUICK_VIEWS: { view: View; label: string }[] = [
  { view: "month", label: "This month" },
  { view: "week", label: "This week" },
  { view: "weekends", label: "Weekends" },
];

const DAYS_IN_STRIP = 15;

const LAYOUT: ListingLayout = { spotlight: 2, step: 20 };

export function CleanBrowse({
  events,
  today,
  ad,
  listEvent,
}: {
  events: BloomEvent[];
  today: LocalDate;
  /** The sponsored ad for today, if any is live. */
  ad: ShownAd | null;
  /** Where "List an event" goes (an email to Bloom), read on the server. */
  listEvent?: string;
}) {
  const { params, listing, groups, more } = useListing(events, today, LAYOUT);
  return (
    <>
      <EventsHero params={params} listing={listing} />
      <DayStrip params={params} listing={listing} />
      <section className={s.results} aria-label="Events">
        {/* Only for a search: a heading that came and went with each filter would shift the results. */}
        {params.text && <SearchHeading params={params} listing={listing} />}
        <div className={`${t.container} ${s.columns}`}>
          <Filters params={params} places={listing.places} listEvent={listEvent} />
          <Results params={params} listing={listing} groups={groups} more={more} ad={ad} />
        </div>
      </section>
    </>
  );
}

function EventsHero({ params, listing }: { params: ListingParams; listing: Listing }) {
  const keep = toSearch({ ...params, view: DEFAULT_VIEW, date: undefined }).slice(1);
  return (
    <section className={s.hero}>
      <div className={`${t.container} ${s.heroColumns}`}>
        <div className={s.heroCopy}>
          <p className={t.eyebrow}>WHAT’S ON</p>
          <h1 className={s.heroTitle}>
            Fun events for kids
            <br />
            <strong>{listing.plan.titleEnd}</strong>
          </h1>
          <p className={s.heroLead}>
            Weekly sessions, open days and family events for ages 5 to 15 across Lagos. Free and low-cost options
            included.
          </p>
          <div className={s.quickRow}>
            <nav className={s.segmented} aria-label="Dates">
              {QUICK_VIEWS.map(({ view, label }) => (
                <ListingLink
                  key={view}
                  href={href(params, { view, date: undefined })}
                  className={s.segment}
                  aria-current={params.view === view && !params.date ? "page" : undefined}
                >
                  {label}
                </ListingLink>
              ))}
            </nav>
            <DatePicker
              today={listing.today}
              selected={params.view === "date" ? listing.plan.from : undefined}
              eventDays={listing.eventDays}
              keep={keep}
              className={s.pick}
              classes={{ chip: t.chip, button: t.button }}
            />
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
      <p className={t.eyebrow}>SEARCH RESULTS</p>
      <h2 className={s.searchTitle}>Results for “{params.text}”</h2>
      <p className={s.searchLead}>
        {listing.total === 1 ? "1 event matches" : `${listing.total} events match`} your search.
      </p>
    </div>
  );
}

// Today and the next two weeks; each day opens that day's events.
function DayStrip({ params, listing }: { params: ListingParams; listing: Listing }) {
  const current = params.view === "date" ? listing.plan.from : listing.today;
  const days = Array.from({ length: DAYS_IN_STRIP }, (_, i) => addDays(listing.today, i));
  return (
    <nav className={s.strip} aria-label="Days">
      <div className={t.container}>
        <ScrollRow
          label="days"
          classes={{ root: s.stripRow, track: s.stripTrack, button: s.stripButton, fade: s.stripFade }}
        >
          {days.map((date, i) => (
            <ListingLink
              key={date}
              href={href(params, { view: "date", date })}
              className={s.day}
              aria-current={date === current ? "date" : undefined}
            >
              <span className={s.dayName}>{i === 0 ? "Today" : weekdayShort(date)}</span>
              <span className={s.dayNumber}>
                {i === 0 ? `${weekdayShort(date)} ${dayOfMonth(date)}` : dayOfMonth(date)}
              </span>
            </ListingLink>
          ))}
        </ScrollRow>
      </div>
    </nav>
  );
}

function Results({
  params,
  listing,
  groups,
  more,
  ad,
}: {
  params: ListingParams;
  listing: Listing;
  /** The results shown so far. */
  groups: ResultGroup[];
  /** Shows the next few; missing once all are shown. */
  more?: () => void;
  ad: ShownAd | null;
}) {
  const viewChip =
    params.view === DEFAULT_VIEW
      ? undefined
      : params.view === "date"
        ? listing.rangeText
        : QUICK_VIEWS.find((v) => v.view === params.view)!.label;
  // The search term is in the page title, so it isn't a chip.
  const chips = activeChips({ ...params, text: undefined }, viewChip);
  return (
    <div className={s.resultsColumn}>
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
          <FiltersButton active={Math.max(0, chips.length - 1 - Number(!!viewChip))} />
          <SortMenu params={params} />
        </div>
      </div>

      {listing.spotlight.length > 0 && (
        <section className={s.group} aria-labelledby="spotlight">
          <h2 id="spotlight" className={s.groupTitle}>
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

function SortMenu({ params }: { params: ListingParams }) {
  const keep = new URLSearchParams(toSearch({ ...params, sort: "soonest" }));
  return (
    <FilterForm state={toSearch(params)} auto className={s.sortForm}>
      {[...keep].map(([name, value], i) => (
        <input key={`${name}-${i}`} type="hidden" name={name} value={value} />
      ))}
      <label className={s.sort}>
        <span>Sort:</span>
        <select name="sort" defaultValue={params.sort}>
          {SORTS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <span aria-hidden>▾</span>
      </label>
      <noscript>
        <button type="submit">Sort</button>
      </noscript>
    </FilterForm>
  );
}

function Empty({ params, listing, ad }: { params: ListingParams; listing: Listing; ad: ShownAd | null }) {
  const place = params.areas[0] ?? params.states[0];
  const when = listing.plan.titleEnd;
  const filtered = hasFilters(params);
  return (
    <>
      <section className={s.empty} aria-labelledby="empty-title">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={withBase("/empty-state.png")} alt="" width={206} height={176} className={s.emptyArt} />
        <h2 id="empty-title" className={s.emptyTitle}>
          {filtered ? "No events match your filters" : `Nothing on ${when} yet`}
        </h2>
        <p className={s.emptyLead}>
          {place
            ? `There’s nothing on in ${place} ${when}. Try a different date or area, or see what’s on nearby.`
            : filtered
              ? `Nothing matches ${when}. Try a different date or fewer filters.`
              : "New events are added every week. Try another date, or get the weekly round-up."}
        </p>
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
