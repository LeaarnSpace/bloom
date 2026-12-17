"use client";

import { DayStrip, QuickViews } from "@/events/components/BrowseNav";
import busy from "@/site/components/busy.module.css";
import { DatePicker } from "@/events/components/DatePicker";
import { ListingLink } from "@/site/components/ListingLink";
import { LoadMore } from "@/events/components/LoadMore";
import { SearchButton } from "@/events/components/SearchPanel";
import { SharePeriod } from "@/events/components/SharePeriod";
import { SponsoredAd } from "@/events/components/SponsoredAd";
import { useListing, type ListingSeed } from "@/events/components/useListing";
import type { ShownAd } from "@/events/lib/ad-urls";
import { BROWSE_COPY, emptyActions, emptyCopy, LAYOUTS, nextLink, viewLabel } from "@/events/lib/browse";
import type { CardOccurrence } from "@/events/lib/card-event";
import { DEFAULT_VIEW } from "@/events/lib/dates";
import { plural, stateOf, type Listing, type ResultGroup } from "@/events/lib/listing";
import { activeChips, activeFilterCount, type ListingParams, sortChoice, toSearch } from "@/events/lib/params";
import { EventCard } from "./EventCard";
import { Filters, FiltersButton } from "./Filters";
import { CalendarIcon, SearchIcon, ShareIcon, SmallCloseIcon, SortIcon } from "@/site/designs/warm/icons";
import { RoundupCard } from "./RoundupCard";
import s from "@/site/designs/warm/landing.module.css";
import t from "@/site/designs/warm/tokens.module.css";
import { withBase } from "@/events/lib/paths";
import { SortSelect } from "@/site/components/SortSelect";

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
          {BROWSE_COPY.phoneSearch}
        </SearchButton>
      </div>
      <div className={`${t.container} ${s.body}`}>
        {/* Only for a search: a heading that came and went with each filter would shift the results. */}
        {params.text && <h2 className={s.resultsTitle}>{BROWSE_COPY.resultsFor(params.text)}</h2>}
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
              <Results params={params} listing={listing} groups={groups} shown={shown} more={more} ad={ad} />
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
                    {BROWSE_COPY.pickDate}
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
      <SortSelect
        {...sortChoice(params)}
        classes={{ form: s.sortForm, label: s.sort, prefix: s.sortPrefix }}
        arrow={<SortIcon />}
      />
    </div>
  );
}

function Results({
  params,
  listing,
  groups,
  shown,
  more,
  ad,
}: {
  params: ListingParams;
  listing: Listing;
  /** The results shown so far, and how many. */
  groups: ResultGroup[];
  shown: number;
  /** Shows the next few; missing once all are shown. */
  more?: () => void;
  ad: ShownAd | null;
}) {
  const hot = listing.spotlight;
  const next = nextLink(params, listing);
  return (
    <>
      {hot.length > 0 && <Hot occurrences={hot} title={BROWSE_COPY.spotlight} />}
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
      {!more && next && (
        <div className={s.more}>
          <ListingLink href={next.href} className={t.chip}>
            {next.label}
          </ListingLink>
        </div>
      )}
      {/* Phones: the round-up card comes after the results. */}
      <RoundupCard className={s.roundupPhone} />
      <p className={s.showing}>Showing {plural(shown + hot.length)}</p>
    </>
  );
}

function Hot({ occurrences, title }: { occurrences: CardOccurrence[]; title: string }) {
  return (
    <section className={s.group} aria-labelledby="warm-hot">
      <h2
        id="warm-hot"
        className={title === BROWSE_COPY.spotlight ? `${s.groupTitle} ${s.spotlightTitle}` : s.groupTitle}
      >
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

// No results (worded and offering what the clean design does, in warm's look),
// then the spotlight or what's popular, with the ad under it as in clean.
function Empty({ params, listing, ad }: { params: ListingParams; listing: Listing; ad: ShownAd | null }) {
  const spotlight = listing.spotlight.length > 0;
  const hot = spotlight ? listing.spotlight : (listing.empty?.popular ?? []);
  const when = listing.plan.titleEnd;
  const { title, lead } = emptyCopy(params, listing);
  const { buttons, suggestions } = emptyActions(params, listing);
  return (
    <>
      <div className={s.empty}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={withBase("/no-results.webp")} alt="" width={332} height={332} className={s.emptyArt} />
        <h2 className={s.emptyTitle}>{title}</h2>
        <p className={s.emptyText}>{lead}</p>
        {buttons.length > 0 && (
          <div className={s.emptyActions}>
            {buttons.map((b) => (
              <ListingLink key={b.label} href={b.href} className={b.primary ? t.button : t.chip}>
                {b.label}
              </ListingLink>
            ))}
          </div>
        )}
        {suggestions.length > 0 && (
          <ul className={s.suggestions} aria-label="Suggestions">
            {suggestions.map((sg) => (
              <li key={sg.label}>
                <ListingLink href={sg.href} className={t.chip}>
                  {sg.label}
                </ListingLink>
              </li>
            ))}
          </ul>
        )}
      </div>
      {hot.length > 0 && (
        <Hot
          occurrences={hot}
          title={spotlight ? BROWSE_COPY.spotlight : BROWSE_COPY.popular(when, stateOf(params, listing.places))}
        />
      )}
      {ad && <SponsoredAd ad={ad} />}
      <RoundupCard className={s.roundupPhone} />
    </>
  );
}
