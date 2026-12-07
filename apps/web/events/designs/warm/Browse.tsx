"use client";

import Image from "next/image";
import { addDays, type BloomEvent, type EventOccurrence, type LocalDate } from "@bloom/core";
import { DatePicker } from "@/events/components/DatePicker";
import { ListingLink } from "@/events/components/ListingLink";
import { LoadMore } from "@/events/components/LoadMore";
import { ScrollRow } from "@/events/components/ScrollRow";
import { SponsoredAd } from "@/events/components/SponsoredAd";
import { useListing } from "@/events/components/useListing";
import type { ShownAd } from "@/events/lib/ad-urls";
import { dayOfMonth, DEFAULT_VIEW, weekdayShort, type DateGroup, type View } from "@/events/lib/dates";
import { plural, stateOf, type Listing, type ListingLayout, type ResultGroup } from "@/events/lib/listing";
import { hasFilters, href, toSearch, type ListingParams } from "@/events/lib/params";
import { EventCard } from "./EventCard";
import { Filters, FiltersButton } from "./Filters";
import { CalendarIcon } from "./icons";
import { RoundupCard } from "./RoundupCard";
import noResults from "./images/no-results.png";
import s from "./landing.module.css";
import t from "./tokens.module.css";

// The warm What's on page below the header, worked out in the browser from
// the upcoming events, so every date and filter change is instant. Figma:
// 1884:39347 this week, 1884:38320 this weekend, 1884:41399 this month,
// 1884:42422 results, 1884:40372 no results.

/** More results load as the visitor scrolls ("Showing 12 events"). */
const LAYOUT: ListingLayout = { spotlight: 2, step: 12 };

const QUICK_VIEWS: { view: View; label: string }[] = [
  { view: "month", label: "This month" },
  { view: "week", label: "This week" },
  { view: "weekends", label: "Weekends" },
];

const DAYS_IN_STRIP = 14;

export function WarmBrowse({
  events,
  today,
  ad,
}: {
  events: BloomEvent[];
  today: LocalDate;
  /** The sponsored ad for today, if any is live. */
  ad: ShownAd | null;
}) {
  const { params, listing, groups, shown, more } = useListing(events, today, LAYOUT);
  return (
    <>
      <Hero params={params} listing={listing} />
      <div className={`${t.container} ${s.body}`}>
        {/* Only for a search: a heading that came and went with each filter would shift the results. */}
        {params.text && <h2 className={s.resultsTitle}>Results for “{params.text}”</h2>}
        <div className={s.columns}>
          <div className={s.filters}>
            <Filters params={params} places={listing.places} />
          </div>
          <div className={s.results}>
            <DayStrip params={params} listing={listing} />
            <div className={s.toolbar}>
              <FiltersButton active={activeFilters(params)} />
            </div>
            {listing.total === 0 ? (
              <Empty params={params} listing={listing} ad={ad} />
            ) : (
              <Results listing={listing} groups={groups} shown={shown} more={more} ad={ad} />
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function Hero({ params, listing }: { params: ListingParams; listing: Listing }) {
  const keep = toSearch({ ...params, view: DEFAULT_VIEW, date: undefined }).slice(1);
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
            Weekly sessions, open days and family events for ages 5 to 15 across Lagos. Free and low-cost options
            included.
          </p>
          <div className={s.when}>
            <span className={t.label}>WHEN</span>
            <nav className={s.quick} aria-label="Dates">
              {QUICK_VIEWS.map(({ view, label }) => (
                <ListingLink
                  key={view}
                  href={href(params, { view, date: undefined })}
                  className={`${t.chip} ${s.quickChip}`}
                  aria-current={params.view === view && !params.date ? "page" : undefined}
                >
                  {label}
                </ListingLink>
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
                  Pick a date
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
        {days.map((date, i) => (
          <ListingLink
            key={date}
            href={href(params, { view: "date", date })}
            className={s.day}
            aria-current={date === current ? "date" : undefined}
          >
            <span className={s.dayName}>{i === 0 ? "Today" : weekdayShort(date)}</span>
            <span>{dayOfMonth(date)}</span>
          </ListingLink>
        ))}
      </ScrollRow>
    </nav>
  );
}

function Results({
  listing,
  groups,
  shown,
  more,
  ad,
}: {
  listing: Listing;
  /** The results shown so far, and how many. */
  groups: ResultGroup[];
  shown: number;
  /** Shows the next few; missing once all are shown. */
  more?: () => void;
  ad: ShownAd | null;
}) {
  const hot = listing.spotlight;
  return (
    <>
      {hot.length > 0 && <Hot occurrences={hot} title="Spotlight" />}
      {ad && <SponsoredAd ad={ad} />}
      {groups.map(({ group, occurrences }) => (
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
      {more && <LoadMore onMore={more} />}
      <p className={s.showing}>Showing {plural(shown + hot.length)}</p>
    </>
  );
}

function Hot({ occurrences, title }: { occurrences: EventOccurrence[]; title: string }) {
  return (
    <section className={s.group} aria-labelledby="warm-hot">
      <h2 id="warm-hot" className={s.groupTitle}>
        {title}
      </h2>
      <div className={s.cards}>
        {occurrences.map((o) => (
          <EventCard key={`${o.event.id}-${o.date}`} occurrence={o} variant="hot" />
        ))}
      </div>
    </section>
  );
}

// No results (worded as in the clean design), then the spotlight or what's
// popular, with the ad under it as in clean.
function Empty({ params, listing, ad }: { params: ListingParams; listing: Listing; ad: ShownAd | null }) {
  const spotlight = listing.spotlight.length > 0;
  const hot = spotlight ? listing.spotlight : (listing.empty?.popular ?? []);
  const place = params.areas[0] ?? params.states[0];
  const when = listing.plan.titleEnd;
  const filtered = hasFilters(params);
  return (
    <>
      <div className={s.empty}>
        <Image src={noResults} alt="" className={s.emptyArt} sizes="20.75rem" loading="eager" />
        <h2 className={s.emptyTitle}>{filtered ? "No events match your filters" : `Nothing on ${when} yet`}</h2>
        <p className={s.emptyText}>
          {place
            ? `There’s nothing on in ${place} ${when}. Try a different date or area, or see what’s on nearby.`
            : filtered
              ? `Nothing matches ${when}. Try a different date or fewer filters.`
              : "New events are added every week. Try another date, or get the weekly round-up."}
        </p>
      </div>
      {hot.length > 0 && (
        <Hot
          occurrences={hot}
          title={spotlight ? "Spotlight" : `Popular ${when} in ${stateOf(params, listing.places)}`}
        />
      )}
      {ad && <SponsoredAd ad={ad} />}
    </>
  );
}

/** As in the clean design: the group's title, then its dates. */
function groupTitle(group: DateGroup): string {
  return group.range ? `${group.title} · ${group.range}` : group.title;
}

const activeFilters = (p: ListingParams) =>
  p.ageBands.length +
  p.genres.length +
  p.states.length +
  p.areas.length +
  Number(p.priceMin !== undefined || p.priceMax !== undefined);
