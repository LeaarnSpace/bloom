"use client";

import { routes } from "@bloom/design-kit";
import { ActivitySearch } from "@/activities/components/ActivitySearch";
import { ActivitySort } from "@/activities/components/ActivitySort";
import { ShareCategory } from "@/activities/components/ShareCategory";
import { useActivities, type ActivitiesSeed } from "@/activities/components/useActivities";
import {
  ACTIVITIES_COPY,
  CATEGORY_CHIPS,
  chosen,
  emptyLead,
  emptyTitle,
  resultsTitle,
  showMoreLabel,
  sortNote,
} from "@/activities/lib/copy";
import type { ActivityListing } from "@/activities/lib/listing";
import { clearAllHref, DEFAULT_PARAMS, filterChips, href, type ActivityParams } from "@/activities/lib/params";
import busyLook from "@/events/components/busy.module.css";
import { Crumbs } from "@/events/components/Crumbs";
import { ListingLink } from "@/events/components/ListingLink";
import { SearchIcon, ShareIcon, SmallCloseIcon, SortIcon } from "@/events/designs/warm/icons";
import l from "@/events/designs/warm/landing.module.css";
import t from "@/events/designs/warm/tokens.module.css";
import { ActivityCard } from "./ActivityCard";
import { Daisy } from "./Daisy";
import { Filters, FiltersButton } from "./Filters";
import s from "./activities.module.css";

// The page under the header: laid out as warm's What's on page, whose styles
// (l) it shares. The server draws the first view; the rest is worked out in
// the browser (useActivities).
export function Browse({ seed }: { seed: ActivitiesSeed }) {
  const { params, listing, items, left, showMore, busy } = useActivities(seed);
  return (
    <>
      <Crumbs filled path={[{ label: "Home", href: routes.home() }, { label: "Activities" }]} />
      <Hero params={params} open={listing.open} />
      <div className={`${t.container} ${s.body}`}>
        <ResultsHead params={params} total={listing.total} today={listing.today} />
        <div className={l.columns}>
          <div className={l.filters}>
            <Filters params={params} areas={listing.areas} />
          </div>
          <div className={`${s.results} ${busy ? busyLook.busy : ""}`} aria-busy={busy || undefined}>
            {listing.total === 0 && <Empty params={params} listing={listing} />}
            {items.map((activity) => (
              <ActivityCard key={activity.id} activity={activity} />
            ))}
            {left > 0 && (
              <button type="button" className={`${t.button} ${s.outline} ${s.more}`} onClick={showMore}>
                {showMoreLabel(left)}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function Hero({ params, open }: { params: ActivityParams; open: ActivityListing["open"] }) {
  return (
    <section className={t.container}>
      <div className={s.hero}>
        <div className={s.heroCopy}>
          <h1 className={s.title}>{ACTIVITIES_COPY.title}</h1>
          <p className={s.lead}>{ACTIVITIES_COPY.lead}</p>
          <ActivitySearch
            params={params}
            icon={<SearchIcon className={s.searchIcon} />}
            classes={{ form: s.search, input: s.searchInput }}
          >
            <button type="submit" className={`${t.button} ${s.searchButton}`}>
              Search
            </button>
          </ActivitySearch>
          <nav aria-label="Categories">
            <ul className={s.categories}>
              <li>
                <CategoryLink params={params} label={ACTIVITIES_COPY.allCategories} />
              </li>
              {CATEGORY_CHIPS.map(({ slug, label }) => (
                <li key={slug}>
                  {open.includes(slug) ? (
                    <CategoryLink params={params} category={slug} label={label} />
                  ) : (
                    <span
                      className={`${t.chip} ${s.category} ${s.unavailable}`}
                      aria-current={params.category === slug ? "page" : undefined}
                    >
                      {label}
                      <span className={t.visuallyHidden}>: no activities yet</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <Daisy className={s.daisy} />
      </div>
    </section>
  );
}

function CategoryLink({
  params,
  category,
  label,
}: {
  params: ActivityParams;
  category?: ActivityParams["category"];
  label: string;
}) {
  return (
    <ListingLink
      href={href(params, { category })}
      className={`${t.chip} ${s.category}`}
      aria-current={params.category === category ? "page" : undefined}
    >
      {label}
    </ListingLink>
  );
}

// The count and the sort; below 1024, the filter button and the filters in
// use too, as on What's on.
function ResultsHead({ params, total, today }: { params: ActivityParams; total: number; today: string }) {
  const chips = filterChips(params);
  return (
    <div className={s.resultsHead}>
      <div className={s.resultsText}>
        <h2 className={s.resultsTitle} aria-live="polite">
          {resultsTitle(params, total)}
        </h2>
        <p className={s.sorted}>{sortNote(params)}</p>
      </div>
      <div className={s.chipRow}>
        <FiltersButton active={chips.length} />
        {chips.length > 0 && (
          <ul className={l.activeChips} aria-label="Active filters">
            {chips.map((chip) => (
              <li key={chip.label}>
                <ListingLink href={chip.remove} className={l.activeChip} aria-label={`Remove ${chip.label}`}>
                  {chip.label}
                  <SmallCloseIcon />
                </ListingLink>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className={s.controls}>
        <ActivitySort
          params={params}
          classes={{ form: l.sortForm, label: l.sort, prefix: l.sortPrefix }}
          arrow={<SortIcon />}
        />
        <ShareCategory category={params.category} today={today} className={s.share}>
          <ShareIcon />
        </ShareCategory>
      </div>
    </div>
  );
}

function Empty({ params, listing }: { params: ActivityParams; listing: ActivityListing }) {
  return (
    <>
      <section className={s.empty} aria-labelledby="empty-title">
        <p className={t.label}>{ACTIVITIES_COPY.noMatches}</p>
        <h2 id="empty-title" className={s.emptyTitle}>
          {emptyTitle(params)}
        </h2>
        <p className={s.emptyText}>{emptyLead(params)}</p>
        {listing.suggestions.length > 0 && (
          <ul className={s.suggestions}>
            {listing.suggestions.map((suggestion) => (
              <li key={suggestion.title}>
                <ListingLink href={suggestion.href} className={s.suggestion}>
                  <span className={s.suggestionTitle}>{suggestion.title}</span>
                  <span className={s.suggestionNote}>{suggestion.note}</span>
                </ListingLink>
              </li>
            ))}
          </ul>
        )}
        <div className={s.emptyActions}>
          {chosen(params) && (
            <ListingLink href={clearAllHref(params)} className={t.button}>
              {ACTIVITIES_COPY.clear}
            </ListingLink>
          )}
          <ListingLink href={href(DEFAULT_PARAMS)} className={`${t.button} ${chosen(params) ? s.outline : ""}`}>
            {ACTIVITIES_COPY.seeAll}
          </ListingLink>
        </div>
      </section>
      {listing.related.length > 0 && (
        <>
          <div>
            <h2 className={s.relatedTitle}>{ACTIVITIES_COPY.related}</h2>
            <p className={s.relatedLead}>{ACTIVITIES_COPY.relatedLead}</p>
          </div>
          {listing.related.map((activity) => (
            <ActivityCard key={activity.id} activity={activity} />
          ))}
        </>
      )}
    </>
  );
}
