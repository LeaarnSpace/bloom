"use client";

import { cx } from "@bloom/core";
import { useEffect, useRef } from "react";
import { routes } from "@bloom/design-kit";
import { ActivitySearch } from "@/activities/components/ActivitySearch";
import { ShareCategory } from "@/activities/components/ShareCategory";
import { useActivities, type ActivitiesSeed } from "@/activities/components/useActivities";
import {
  ACTIVITIES_COPY,
  categoryChips,
  emptyActions,
  emptyLead,
  emptyTitle,
  resultsTitle,
  showMoreLabel,
  sortNote,
} from "@/activities/lib/copy";
import type { ActivityListing } from "@/activities/lib/listing";
import { activeChips, type ActivityParams, clearAllHref, sortChoice } from "@/activities/lib/params";
import busy from "@/site/components/busy.module.css";
import { Crumbs } from "@/site/components/Crumbs";
import { CloseIcon, DoneIcon, SearchIcon, ShareIcon } from "@/site/components/icons";
import { ListingLink } from "@/site/components/ListingLink";
import l from "@/site/designs/clean/landing.module.css";
import t from "@/site/designs/clean/tokens.module.css";
import { ActivityGrid } from "./ActivityCard";
import { Filters, FiltersButton } from "./Filters";
import s from "./activities.module.css";
import { SortSelect } from "@/site/components/SortSelect";

const SEARCH_ID = "activities-search";

// "Activities (browse & filter)" (434:5395) and "no results" (434:5457), below
// the header. Phones follow the What's on page. Every choice is worked out in
// the browser (useActivities), so only the results change.
export function CleanBrowse({ seed }: { seed: ActivitiesSeed }) {
  const { params, listing, items, left, showMore, busy: working } = useActivities(seed);
  const results = useRef<HTMLElement>(null);
  return (
    <>
      <Crumbs filled path={[{ label: "Home", href: routes.home() }, { label: "Activities" }]} />
      <section className={s.hero}>
        <div className={t.container}>
          <h1 className={s.title}>{ACTIVITIES_COPY.title}</h1>
          <p className={s.lead}>{ACTIVITIES_COPY.lead}</p>
          <div className={s.panel}>
            <p className={s.panelTitle}>{ACTIVITIES_COPY.panel.toUpperCase()}</p>
            <ActivitySearch id={SEARCH_ID} params={params} icon={<SearchIcon />} auto classes={{ form: s.search }} />
            <Filters
              params={params}
              areas={listing.areas}
              searchId={SEARCH_ID}
              onShow={() => results.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            />
          </div>
        </div>
      </section>

      <section ref={results} className={s.results} aria-label="Activities">
        <div className={t.container}>
          <div className={s.bar}>
            <div className={s.barText}>
              <h2 className={s.count} aria-live="polite">
                {resultsTitle(params, listing.total)}
              </h2>
              <ActiveFilters params={params} />
            </div>
            <div className={s.controls}>
              <FiltersButton params={params} />
              <SortSelect {...sortChoice(params)} classes={{ form: l.sortForm, label: l.sort }} />
              <ShareCategory category={params.category} today={listing.today} className={s.share}>
                <ShareIcon />
              </ShareCategory>
            </div>
          </div>
          <CategoryChips params={params} open={listing.open} />
          <div className={cx(s.list, working && busy.busy)} aria-busy={working || undefined}>
            {listing.total > 0 ? <ActivityGrid activities={items} /> : <Empty params={params} listing={listing} />}
            {left > 0 && (
              <button type="button" className={cx(t.buttonSecondary, s.more)} onClick={showMore}>
                {showMoreLabel(left)}
              </button>
            )}
          </div>
        </div>
      </section>

      {listing.related.length > 0 && (
        <section className={s.related} aria-labelledby="related">
          <div className={t.container}>
            <h2 id="related" className={s.sectionTitle}>
              {ACTIVITIES_COPY.related}
            </h2>
            <p className={s.sectionLead}>{ACTIVITIES_COPY.relatedLead}</p>
            <ActivityGrid activities={listing.related} />
          </div>
        </section>
      )}
    </>
  );
}

/**
 * The filters in use, on the line that otherwise says how the results are
 * sorted. The line keeps its height and scrolls sideways, so ticking a filter
 * never moves the results.
 */
function ActiveFilters({ params }: { params: ActivityParams }) {
  const chips = activeChips(params);
  if (chips.length === 0) return <p className={s.sorted}>{sortNote(params)}</p>;
  return (
    <div className={s.sorted}>
      <ul className={s.active} aria-label="Active filters">
        {chips.map((chip) => (
          <li key={chip.label}>
            <ListingLink href={chip.remove} className={l.filterChip} aria-label={`Remove ${chip.label}`}>
              {chip.label}
              <CloseIcon />
            </ListingLink>
          </li>
        ))}
      </ul>
      <ListingLink href={clearAllHref(params)} className={s.clearAll}>
        {ACTIVITIES_COPY.clearAll}
      </ListingLink>
    </div>
  );
}

function CategoryChips({ params, open }: { params: ActivityParams; open: ActivityListing["open"] }) {
  const row = useRef<HTMLUListElement>(null);
  // On phones the row scrolls sideways: start with the chosen category in view.
  useEffect(() => {
    const list = row.current!;
    const chip = list.querySelector<HTMLElement>("[aria-current]")!.parentElement!;
    list.scrollLeft = chip.offsetLeft - (list.firstElementChild as HTMLElement).offsetLeft;
  }, []);
  return (
    <nav aria-label="Categories">
      <ul ref={row} className={s.categories}>
        {categoryChips(params, open).map((chip) => (
          <li key={chip.key}>
            {chip.available ? (
              <ListingLink href={chip.href} className={s.category} aria-current={chip.current ? "true" : undefined}>
                {chip.current && <DoneIcon />}
                {chip.label}
              </ListingLink>
            ) : (
              <span className={s.category} data-unavailable="" title={ACTIVITIES_COPY.unavailable}>
                {chip.label}
                <span className={t.visuallyHidden}>: no activities yet</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Empty({ params, listing }: { params: ActivityParams; listing: ActivityListing }) {
  return (
    <section className={s.empty} aria-labelledby="empty-title">
      <p className={t.eyebrow}>{ACTIVITIES_COPY.noMatches.toUpperCase()}</p>
      <h2 id="empty-title" className={s.emptyTitle}>
        {emptyTitle(params)}
      </h2>
      <p className={s.emptyLead}>{emptyLead(params)}</p>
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
        {emptyActions(params).map((action) => (
          <ListingLink key={action.label} href={action.href} className={action.primary ? t.button : t.buttonSecondary}>
            {action.label}
          </ListingLink>
        ))}
      </div>
    </section>
  );
}
