import Link from "next/link";
import { addDays } from "@bloom/core";
import { DatePicker } from "@/events/components/DatePicker";
import { FilterForm } from "@/events/components/FilterForm";
import { CloseIcon } from "@/events/components/icons";
import { ScrollRow } from "@/events/components/ScrollRow";
import { dayOfMonth, weekdayShort, type View } from "@/events/lib/dates";
import { clearFiltersHref, plural, stateOf, type Listing } from "@/events/lib/listing";
import { activeChips, hasFilters, href, SORTS, toSearch, type ListingParams } from "@/events/lib/params";
import { withBase } from "@/events/lib/paths";
import { EventCard } from "./EventCard";
import { Filters, FiltersButton } from "./Filters";
import s from "./landing.module.css";
import { RoundupForm } from "./RoundupForm";
import { BloomHero, CleanPage, ProviderCta } from "./Shell";
import t from "./tokens.module.css";

// "Bloom Whats on Homepage A" (1638:30282) and its date views: weekends
// (1847:34955), this month (1847:35629), pick a date (1847:36615), no results
// (1847:37362) and search results (1904:33154).

const QUICK_VIEWS: { view: View; label: string }[] = [
  { view: "week", label: "This week" },
  { view: "weekends", label: "Weekends" },
  { view: "month", label: "This month" },
];

const DAYS_IN_STRIP = 15;

export function CleanLanding({ params, listing }: { params: ListingParams; listing: Listing }) {
  const searching = !!params.text;
  return (
    <CleanPage search={params.text}>
      {searching ? (
        <SearchHeader params={params} listing={listing} />
      ) : (
        <EventsHero params={params} listing={listing} />
      )}
      {!searching && <DayStrip params={params} listing={listing} />}
      <section className={s.results} aria-label="Events">
        <div className={`${t.container} ${s.columns}`}>
          <Filters params={params} />
          <Results params={params} listing={listing} />
        </div>
      </section>
      <BloomHero />
      <ProviderCta />
    </CleanPage>
  );
}

function EventsHero({ params, listing }: { params: ListingParams; listing: Listing }) {
  const keep = toSearch({ ...params, view: "week", date: undefined }).slice(1);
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
                <Link
                  scroll={false}
                  key={view}
                  href={href(params, { view, date: undefined })}
                  className={s.segment}
                  aria-current={params.view === view && !params.date ? "page" : undefined}
                >
                  {label}
                </Link>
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

function SearchHeader({ params, listing }: { params: ListingParams; listing: Listing }) {
  return (
    <section className={s.searchHeader}>
      <div className={t.container}>
        <p className={t.eyebrow}>SEARCH RESULTS</p>
        <h1 className={s.searchTitle}>Results for “{params.text}”</h1>
        <p className={s.searchLead}>
          {listing.total === 1 ? "1 event matches" : `${listing.total} events match`} your search.
        </p>
      </div>
    </section>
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
            <Link
              scroll={false}
              key={date}
              href={href(params, { view: "date", date })}
              className={s.day}
              aria-current={date === current ? "date" : undefined}
            >
              <span className={s.dayName}>{i === 0 ? "Today" : weekdayShort(date)}</span>
              <span className={s.dayNumber}>
                {i === 0 ? `${weekdayShort(date)} ${dayOfMonth(date)}` : dayOfMonth(date)}
              </span>
            </Link>
          ))}
        </ScrollRow>
      </div>
    </nav>
  );
}

function Results({ params, listing }: { params: ListingParams; listing: Listing }) {
  const viewChip =
    params.view === "week"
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
                <Link scroll={false} href={chip.remove} className={s.filterChip} aria-label={`Remove ${chip.label}`}>
                  {chip.label}
                  <CloseIcon />
                </Link>
              </li>
            ))}
            <li>
              <Link scroll={false} href={clearFiltersHref(params)} className={s.clearAll}>
                Clear all
              </Link>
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

      {listing.groups.map(({ group, occurrences }) => (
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

      {listing.total === 0 && <Empty params={params} listing={listing} />}

      {listing.total > 0 && listing.plan.next && (
        <div className={s.more}>
          <Link
            scroll={false}
            href={href(params, { view: listing.plan.next.view, date: listing.plan.next.from })}
            className={`${t.buttonSecondary} ${s.moreButton}`}
          >
            {listing.plan.next.label}
          </Link>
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

function Empty({ params, listing }: { params: ListingParams; listing: Listing }) {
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
            <Link scroll={false} href={clearFiltersHref(params)} className={t.button}>
              Clear all filters
            </Link>
          )}
          {params.view !== "month" && (
            <Link scroll={false} href={href(params, { view: "month", date: undefined })} className={t.buttonSecondary}>
              Show this month
            </Link>
          )}
        </div>
        {listing.empty && listing.empty.suggestions.length > 0 && (
          <>
            <hr className={s.emptyRule} />
            <ul className={s.suggestions} aria-label="Suggestions">
              {listing.empty.suggestions.map((sg) => (
                <li key={sg.label}>
                  <Link scroll={false} href={sg.href} className={`${t.chip} ${s.suggestion}`}>
                    {sg.label}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {listing.empty && listing.empty.popular.length > 0 && (
        <section className={s.group} aria-labelledby="popular">
          <h2 id="popular" className={s.groupTitle}>
            Popular {when} in {stateOf(params)}
          </h2>
          {listing.empty.popular.map((o) => (
            <EventCard key={`${o.event.id}-${o.date}`} occurrence={o} />
          ))}
        </section>
      )}
    </>
  );
}
