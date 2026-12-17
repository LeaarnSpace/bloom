"use client";

import { panelStyles } from "@bloom/designs/menu";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { AGE_BANDS, cx, platformToday } from "@bloom/core";
import { pastelFor } from "@/site/lib/art";
import type { CardEvent } from "@/events/lib/card-event";
import { dayOfMonth, shortDate, weekdayShort } from "@/events/lib/dates";
import { priceSummary } from "@/events/lib/format";
import { eventHref } from "@/events/lib/links";
import { plural } from "@/events/lib/listing";
import { isListing } from "@/events/lib/navigate";
import { goTo, isPlainClick } from "@/site/lib/navigate";
import { DEFAULT_PARAMS, href } from "@/events/lib/params";
import {
  busiestAreas,
  clearRecentSearches,
  eventMatches,
  POPULAR_SEARCHES,
  recentSearches,
  rememberSearch,
  topicMatches,
} from "@/events/lib/search";
import a11y from "@bloom/designs/a11y.module.css";
import h from "@/site/components/site-header.module.css";
import { ArrowUpRightIcon, BackIcon, ClockIcon, CloseIcon, SearchIcon } from "@/site/components/icons";
import { SearchForm } from "./SearchForm";
import { eventsCatalogue } from "./useListing";

/** The panel's id, for the buttons that open it (popoverTarget). */
export const SEARCH_PANEL_ID = "search-panel";

export interface SearchPanelClasses {
  root?: string;
  /** The design's copy of the header row above the panel (warm). */
  top?: string;
  bar?: string;
  back?: string;
  backLabel?: string;
  field?: string;
  input?: string;
  clear?: string;
  body?: string;
  section?: string;
  sectionHead?: string;
  label?: string;
  clearRecent?: string;
  row?: string;
  rowText?: string;
  rowEnd?: string;
  chips?: string;
  chip?: string;
  searchAll?: string;
  divider?: string;
  tile?: string;
  tileDay?: string;
  tileNumber?: string;
  eventText?: string;
  eventTitle?: string;
  eventMeta?: string;
}

/**
 * Opens the search panel, closing whatever popover it's in first (the menu
 * drawer), so going back from the search shows the page.
 */
export function SearchButton({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      onClick={(e) => {
        e.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
        document.getElementById(SEARCH_PANEL_ID)?.showPopover();
      }}
    >
      {children}
    </button>
  );
}

// The phone search (Figma "Search (expanded)" 1948:33462 and "Search (typing)"
// 1948:33531; warm 2982:47800 and 2982:48074): a full-screen popover opened
// from the header. Empty, it offers recent and popular searches and quick ways
// in (areas, age bands); while typing, the search itself, matching topics and
// the first matching events. Suggestions come from the upcoming events, loaded
// once (the same cached file the listing uses) when the panel first opens.
export function SearchPanel({
  classes: c,
  searchIcon,
  top,
}: {
  classes: SearchPanelClasses;
  /** Each design draws its own magnifier. */
  searchIcon: ReactNode;
  /** Drawn above the search bar (warm keeps its header row in view). */
  top?: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [events, setEvents] = useState<CardEvent[]>();
  const today = platformToday();

  useEffect(() => {
    const panel = root.current;
    if (!panel) return;
    const onToggle = (e: Event) => {
      if ((e as ToggleEvent).newState !== "open") return;
      setText(input.current?.value ?? "");
      setRecent(recentSearches());
      input.current?.focus();
      eventsCatalogue.load(platformToday()).then(setEvents, (error: unknown) => console.error(error));
    };
    panel.addEventListener("toggle", onToggle);
    return () => panel.removeEventListener("toggle", onToggle);
  }, []);

  const close = () => root.current?.hidePopover();
  const searched = (q: string) => {
    if (q) setRecent(rememberSearch(q));
    close();
  };
  const q = text.trim();
  const searchHref = (term: string) => href(DEFAULT_PARAMS, { text: term });

  return (
    <div
      ref={root}
      id={SEARCH_PANEL_ID}
      popover="auto"
      className={cx(panelStyles.sheet, c.root)}
      aria-label="Search events"
    >
      {top && <div className={c.top}>{top}</div>}
      <div className={cx(panelStyles.sheetBar, c.bar)}>
        <button
          type="button"
          popoverTarget={SEARCH_PANEL_ID}
          popoverTargetAction="hide"
          className={cx(panelStyles.squareButton, h.panelBack, c.back)}
          aria-label="Back"
        >
          <BackIcon />
          <span className={c.backLabel} aria-hidden>
            Back
          </span>
        </button>
        <SearchForm className={cx(panelStyles.field, h.panelField, c.field)} onSearch={searched}>
          {searchIcon}
          <label className={a11y.visuallyHidden} htmlFor="panel-search">
            Search events
          </label>
          <input
            ref={input}
            id="panel-search"
            name="q"
            type="search"
            enterKeyHint="search"
            placeholder="Search events or experiences"
            autoComplete="off"
            className={cx(h.panelInput, c.input)}
            onInput={(e) => setText(e.currentTarget.value)}
          />
          {text && (
            <button
              type="button"
              className={cx(h.panelClear, c.clear)}
              aria-label="Clear search"
              onClick={() => {
                if (input.current) input.current.value = "";
                setText("");
                input.current?.focus();
              }}
            >
              <CloseIcon strokeWidth={1} />
            </button>
          )}
        </SearchForm>
      </div>

      <div className={cx(h.panelBody, c.body)}>
        {q ? (
          <>
            <PanelLink
              href={searchHref(q)}
              className={cx(h.panelRow, h.panelSearchAll, c.row, c.searchAll)}
              onGo={() => searched(q)}
            >
              <SearchIcon />
              <span className={cx(h.panelRowText, c.rowText)}>Search for “{q}”</span>
            </PanelLink>
            <hr className={cx(h.panelDivider, c.divider)} />
            {events && <Typed text={q} events={events} today={today} classes={c} onGo={close} />}
          </>
        ) : (
          <>
            {recent.length > 0 && (
              <section className={cx(h.panelSection, c.section)} aria-labelledby="recent-searches">
                <div className={cx(h.panelHead, c.sectionHead)}>
                  <h2 id="recent-searches" className={cx(h.panelLabel, c.label)}>
                    RECENT SEARCHES
                  </h2>
                  <button
                    type="button"
                    className={cx(h.panelClearRecent, c.clearRecent)}
                    onClick={() => {
                      clearRecentSearches();
                      setRecent([]);
                    }}
                  >
                    Clear
                  </button>
                </div>
                <ul>
                  {recent.map((term) => (
                    <li key={term}>
                      <PanelLink href={searchHref(term)} className={cx(h.panelRow, c.row)} onGo={() => searched(term)}>
                        <ClockIcon />
                        <span className={cx(h.panelRowText, c.rowText)}>{term}</span>
                        <ArrowUpRightIcon className={cx(h.panelRowEnd, c.rowEnd)} />
                      </PanelLink>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <ChipSection title="POPULAR SEARCHES" classes={c}>
              {POPULAR_SEARCHES.map((term) => (
                <PanelLink key={term} href={searchHref(term)} className={c.chip} onGo={() => searched(term)}>
                  {term}
                </PanelLink>
              ))}
            </ChipSection>
            {events && busiestAreas(events).length > 0 && (
              <ChipSection title="BROWSE BY AREA" classes={c}>
                {busiestAreas(events).map((area) => (
                  <PanelLink key={area} href={href(DEFAULT_PARAMS, { areas: [area] })} className={c.chip} onGo={close}>
                    {area}
                  </PanelLink>
                ))}
              </ChipSection>
            )}
            <ChipSection title="BROWSE BY AGE BAND" classes={c}>
              {AGE_BANDS.map((b) => (
                <PanelLink key={b.id} href={href(DEFAULT_PARAMS, { ageBands: [b.id] })} className={c.chip} onGo={close}>
                  {b.min}–{b.max} years
                </PanelLink>
              ))}
            </ChipSection>
          </>
        )}
      </div>
    </div>
  );
}

// Topics and events matching what's typed.
function Typed({
  text,
  events,
  today,
  classes: c,
  onGo,
}: {
  text: string;
  events: CardEvent[];
  today: string;
  classes: SearchPanelClasses;
  onGo: () => void;
}) {
  const topics = topicMatches(events, text, today);
  const found = eventMatches(events, text, today);
  return (
    <>
      {topics.length > 0 && (
        <section className={cx(h.panelSection, c.section)} aria-labelledby="search-topics">
          <h2 id="search-topics" className={cx(h.panelLabel, c.label)}>
            TOPICS
          </h2>
          <ul>
            {topics.map(({ genre, count }) => (
              <li key={genre}>
                <PanelLink
                  href={href(DEFAULT_PARAMS, { genres: [genre] })}
                  className={cx(h.panelRow, c.row)}
                  onGo={onGo}
                >
                  <span className={cx(h.panelRowText, c.rowText)}>{genre}</span>
                  <span className={cx(h.panelRowEnd, c.rowEnd)}>{plural(count)}</span>
                </PanelLink>
              </li>
            ))}
          </ul>
        </section>
      )}
      {found.length > 0 && (
        <section className={cx(h.panelSection, c.section)} aria-labelledby="search-events">
          <h2 id="search-events" className={cx(h.panelLabel, c.label)}>
            EVENTS
          </h2>
          <ul>
            {found.map((o) => (
              <li key={`${o.event.id}-${o.date}`}>
                <a href={eventHref(o)} className={cx(h.panelRow, c.row)} onClick={onGo}>
                  <span
                    className={cx(h.panelTile, c.tile)}
                    style={{ "--art": pastelFor(o.event.id) } as React.CSSProperties}
                  >
                    <span className={cx(h.panelTileDay, c.tileDay)}>{weekdayShort(o.date).toUpperCase()}</span>
                    <span className={cx(h.panelTileNumber, c.tileNumber)}>{dayOfMonth(o.date)}</span>
                  </span>
                  <span className={cx(h.panelEventText, c.eventText)}>
                    <span className={cx(h.panelEventTitle, c.eventTitle)}>{o.event.title}</span>
                    <span className={cx(h.panelEventMeta, c.eventMeta)}>
                      {[shortDate(o.date), o.event.online ? "Online" : o.event.area, priceSummary(o.event)]
                        .filter(Boolean)
                        .join("  ·  ")}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function ChipSection({
  title,
  classes: c,
  children,
}: {
  title: string;
  classes: SearchPanelClasses;
  children: ReactNode;
}) {
  return (
    <section className={cx(h.panelSection, c.section)}>
      <h2 className={cx(h.panelLabel, c.label)}>{title}</h2>
      <div className={cx(h.panelChips, c.chips)}>{children}</div>
    </section>
  );
}

// A suggestion: on the listing it changes the results in place; from an event
// page it opens the listing. Either way the panel closes.
function PanelLink({
  href: to,
  className,
  onGo,
  children,
}: {
  href: string;
  className?: string;
  onGo: () => void;
  children: ReactNode;
}) {
  return (
    <a
      href={to}
      className={className}
      data-listing=""
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        if (!isPlainClick(e)) return;
        onGo();
        if (!isListing(window.location.pathname)) return;
        e.preventDefault();
        goTo(to);
      }}
    >
      {children}
    </a>
  );
}
