import Link from "next/link";
import type { ReactNode } from "react";
import { BloomLogo } from "@bloom/brand-icon/logo";
import { SITE_NAV, siteNavHref } from "@bloom/design-kit";
import { MenuButton, MenuDrawer, panelStyles, type MenuClasses } from "@bloom/designs/menu";
import { cx } from "@/events/lib/cx";
import type { EventsDesign } from "@/events/lib/design";
import { siteUrl } from "@/events/lib/site";
import a11y from "./a11y.module.css";
import { DesignSwitch } from "./DesignSwitch";
import { SEARCH_PANEL_ID, SearchButton, SearchPanel, type SearchPanelClasses } from "./SearchPanel";
import { SearchForm } from "./SearchForm";
import h from "./site-header.module.css";

export interface EventsHeaderClasses {
  header?: string;
  /** The row inside; the design adds its container class here. */
  inner?: string;
  logo?: string;
  nav?: string;
  end?: string;
  search?: string;
  /** The phone header's round search and menu buttons. */
  phoneButton?: string;
  menu?: MenuClasses;
  panel?: SearchPanelClasses;
}

export type { MenuClasses };

// The header of every What's on page in both designs: logo, the site menu
// (design-kit SITE_NAV, as on the home page; we're on Events), the search box
// and the design toggle. On phones the menu and the search box fold into two
// buttons that open the menu drawer and the search panel (Figma 1905:33155,
// 1948:33420, 1948:33462). Each design supplies its look through `classes`.
export function EventsHeader({
  design,
  classes,
  searchIcon,
  panelTop = false,
}: {
  design: EventsDesign;
  classes: EventsHeaderClasses;
  /** Each design draws its own magnifier. */
  searchIcon: ReactNode;
  /** Keep the header row in view above the search panel (warm). */
  panelTop?: boolean;
}) {
  const listEvent = siteUrl.listEvent();
  const logo = (
    <a href={siteUrl.home()} className={classes.logo} aria-label="Bloom home">
      <BloomLogo />
    </a>
  );
  const phoneButtons = (
    <>
      <button
        type="button"
        popoverTarget={SEARCH_PANEL_ID}
        className={cx(h.phoneOnly, panelStyles.squareButton, classes.phoneButton)}
        aria-label="Search events"
      >
        {searchIcon}
      </button>
      <MenuButton className={cx(h.phoneOnly, classes.phoneButton)} />
    </>
  );
  return (
    <header className={classes.header}>
      <div className={classes.inner}>
        {logo}
        <nav aria-label="Main" className={classes.nav}>
          {SITE_NAV.map(({ id, label }) => {
            const href = siteNavHref(id, siteUrl.contactEmail());
            const text = label.toUpperCase();
            // What's on itself is a client-side link; the rest leave the page.
            return href?.startsWith("/") ? (
              <Link key={id} href={href} aria-current={id === "events" ? "page" : undefined}>
                {text}
              </Link>
            ) : href ? (
              <a key={id} href={href}>
                {text}
              </a>
            ) : (
              <span key={id}>{text}</span>
            );
          })}
        </nav>
        <div className={classes.end}>
          <SearchForm className={cx(h.wideOnly, classes.search)}>
            {searchIcon}
            <label className={a11y.visuallyHidden} htmlFor="site-search">
              Search events
            </label>
            <input
              id="site-search"
              name="q"
              type="search"
              placeholder="Search events or experiences"
              autoComplete="off"
              className={h.searchInput}
            />
          </SearchForm>
          <DesignSwitch active={design} />
          {phoneButtons}
        </div>
      </div>
      <MenuDrawer
        logo={logo}
        contactEmail={siteUrl.contactEmail()}
        current="events"
        classes={classes.menu}
        action={listEvent ? { label: "List an event", href: listEvent } : undefined}
        search={
          <SearchButton className={cx(panelStyles.menuSearch, classes.menu?.search)}>
            {searchIcon}
            Search events or experiences
          </SearchButton>
        }
      />
      <SearchPanel
        classes={classes.panel ?? {}}
        searchIcon={searchIcon}
        top={
          panelTop && (
            <div className={classes.inner}>
              {logo}
              <div className={classes.end}>{phoneButtons}</div>
            </div>
          )
        }
      />
    </header>
  );
}
