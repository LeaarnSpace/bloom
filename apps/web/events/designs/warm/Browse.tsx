"use client";

import Image from "next/image";
import { DayStrip, QuickViews } from "@/events/components/BrowseNav";
import busy from "@/events/components/busy.module.css";
import { DatePicker } from "@/events/components/DatePicker";
import { ListingLink } from "@/events/components/ListingLink";
import { LoadMore } from "@/events/components/LoadMore";
import { SearchButton } from "@/events/components/SearchPanel";
import { SharePeriod } from "@/events/components/SharePeriod";
import { SortMenu } from "@/events/components/SortMenu";
import { SponsoredAd } from "@/events/components/SponsoredAd";
import { useListing, type ListingSeed } from "@/events/components/useListing";
import type { ShownAd } from "@/events/lib/ad-urls";
import { BROWSE_COPY, emptyCopy, LAYOUTS, viewLabel } from "@/events/lib/browse";
import type { CardOccurrence } from "@/events/lib/card-event";
import { DEFAULT_VIEW } from "@/events/lib/dates";
import { plural, stateOf, type Listing, type ResultGroup } from "@/events/lib/listing";
import { activeChips, activeFilterCount, toSearch, type ListingParams } from "@/events/lib/params";
import { EventCard } from "./EventCard";
import { Filters, FiltersButton } from "./Filters";
import { CalendarIcon, SearchIcon, ShareIcon, SmallCloseIcon, SortIcon } from "./icons";
import { RoundupCard } from "./RoundupCard";
import noResults from "./images/no-results.png";
import s from "./landing.module.css";
import t from "./tokens.module.css";

// The warm What's on page below the header. The server draws the first view;
// every other date and filter view is worked out in the browser (useListing). Figma:
// 1884:39347 this week, 1884:38320 this weekend, 1884:41399 this month,
// 1884:42422 results, 1884:40372 no results. Phones: 2888:42108 this week,
// 2914:44359 weekend, 2914:45156 month, 2914:45810 results, 2900:42754 none.

const DAYS_IN_STRIP = 14;

export function WarmBrowse({
  seed,
  ad,
}: {
  seed: ListingSeed;
  /** The sponsored ad for today, if any is live. */
  ad: ShownAd | null;
}) {
  const { params, listing, groups, shown, more, busy: working } = useListing(seed, LAYOUTS.warm);
  return (
    <>
      <Hero params={params} listing={listing} />
      {/* Phones: the header's search, as a bar under the hero (Figma "Search"). */}
      <div className={`${t.container} ${s.phoneSearch}`}>
        <SearchButton className={s.searchBar}>
          <SearchIcon />
          Search events or experiences
        </SearchButton>
      </div>
      <div className={`${t.container} ${s.body}`}>
        {/* Only for a search: a heading that came and went with each filter would shift the results. */}
        {params.text && <h2 className={s.resultsTitle}>Results for “{params.text}”</h2>}
        <div className={s.columns}>
          <div className={s.filters}>
            <Filters params={params} places={listing.places} />
          </div>
          <div className={`${s.results} ${working ? busy.busy : ""}`} aria-busy={working || undefined}>
            <DayStrip
              params={params}
              listing={listing}
              days={DAYS_IN_STRIP}
              classes={{ row: s.strip, track: s.stripTrack, button: s.stripButton, day: s.day, dayName: s.dayName }}
            />
            <Toolbar params={params} listing={listing} />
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
          <p className={`${t.chip} ${s.heroChip}`}>{BROWSE_COPY.eyebrow}</p>
          <h1 className={s.heroTitle}>
            {BROWSE_COPY.titleStart}
            <br className={s.titleBreak} /> <strong>{listing.plan.titleEnd}</strong>
          </h1>
          <p className={s.heroLead}>{BROWSE_COPY.lead}</p>
          <div className={s.when}>
            <span className={t.label}>WHEN</span>
            <QuickViews params={params} classes={{ root: s.quick, link: `${t.chip} ${s.quickChip}` }} />
            <span className={s.quickRule} aria-hidden />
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
                    <CalendarIcon />
                    Pick a date
                  </>
                }
              />
              <SharePeriod params={params} today={listing.today} className={s.share} icon={<ShareIcon />} />
            </div>
          </div>
        </div>
        <RoundupCard className={s.roundupWide} />
      </div>
    </section>
  );
}

// Below 1024 (Figma "Filters + sort" 2966:47333): the filter button and the
// active filters in a row that scrolls sideways, then the sort on the right.
function Toolbar({ params, listing }: { params: ListingParams; listing: Listing }) {
  // The search term is in the heading, so it isn't a chip.
  const chips = activeChips({ ...params, text: undefined }, viewLabel(params, listing));
  return (
    <div className={s.toolbar}>
      <div className={s.chipRow}>
        <FiltersButton active={activeFilterCount(params)} />
        {chips.length > 0 && (
          <ul className={s.activeChips} aria-label="Active filters">
            {chips.map((chip) => (
              <li key={chip.label}>
                <ListingLink href={chip.remove} className={s.activeChip} aria-label={`Remove ${chip.label}`}>
                  {chip.label}
                  <SmallCloseIcon />
                </ListingLink>
              </li>
            ))}
          </ul>
        )}
      </div>
      <SortMenu
        params={params}
        classes={{ form: s.sortForm, label: s.sort, prefix: s.sortPrefix }}
        arrow={<SortIcon />}
      />
    </div>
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
      {hot.length > 0 && <Hot occurrences={hot} title={SPOTLIGHT} />}
      {ad && <SponsoredAd ad={ad} />}
      {groups.map(({ group, occurrences }) => (
        <section key={group.key} className={s.group} aria-labelledby={`warm-day-${group.key}`}>
          <h2 id={`warm-day-${group.key}`} className={s.groupTitle}>
            {group.title}
            {group.range && <span className={s.groupRange}>{group.range}</span>}
          </h2>
          <div className={s.cards}>
            {occurrences.map((o) => (
              <EventCard key={`${o.event.id}-${o.date}`} occurrence={o} />
            ))}
          </div>
        </section>
      ))}
      {more && <LoadMore onMore={more} />}
      {/* Phones: the round-up card comes after the results. */}
      <RoundupCard className={s.roundupPhone} />
      <p className={s.showing}>Showing {plural(shown + hot.length)}</p>
    </>
  );
}

const SPOTLIGHT = "Spotlight";

function Hot({ occurrences, title }: { occurrences: CardOccurrence[]; title: string }) {
  return (
    <section className={s.group} aria-labelledby="warm-hot">
      <h2 id="warm-hot" className={title === SPOTLIGHT ? `${s.groupTitle} ${s.spotlightTitle}` : s.groupTitle}>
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
  const when = listing.plan.titleEnd;
  const { title, lead } = emptyCopy(params, listing);
  return (
    <>
      <div className={s.empty}>
        <Image src={noResults} alt="" className={s.emptyArt} sizes="20.75rem" loading="eager" />
        <h2 className={s.emptyTitle}>{title}</h2>
        <p className={s.emptyText}>{lead}</p>
      </div>
      {hot.length > 0 && (
        <Hot
          occurrences={hot}
          title={spotlight ? SPOTLIGHT : `Popular ${when} in ${stateOf(params, listing.places)}`}
        />
      )}
      {ad && <SponsoredAd ad={ad} />}
      <RoundupCard className={s.roundupPhone} />
    </>
  );
}
