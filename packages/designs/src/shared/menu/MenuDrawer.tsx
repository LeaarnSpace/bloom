import type { ReactNode } from "react";
import { SITE_NAV, siteNavHref, type SiteNavId } from "@bloom/design-kit";
import { footerColumns } from "../content";
import { CloseIcon, MenuIcon, NextIcon } from "./icons";
import m from "./menu.module.css";

export interface MenuClasses {
  root?: string;
  bar?: string;
  /** The header's ☰ button (for <MenuButton>). */
  open?: string;
  close?: string;
  search?: string;
  links?: string;
  link?: string;
  bottom?: string;
  button?: string;
  legal?: string;
}

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

/** The id the menu button opens. One menu per page. */
export const MENU_ID = "site-menu";

/** The phone header's ☰ button; opens the menu drawer. */
export function MenuButton({ className }: { className?: string }) {
  return (
    <button type="button" popoverTarget={MENU_ID} className={cx(m.squareButton, className)} aria-label="Menu">
      <MenuIcon />
    </button>
  );
}

// "Menu drawer" (Figma 1948:33420), on the home page and What's on: the site
// menu (SITE_NAV), an optional search box, a main button and the legal links,
// over the whole screen. A popover, so it opens and closes without JavaScript.
export function MenuDrawer({
  logo,
  contactEmail,
  current,
  search,
  action,
  classes: c = {},
}: {
  logo: ReactNode;
  contactEmail?: string;
  /** The page we're on, marked in the list. */
  current?: SiteNavId;
  /** Shown above the links (What's on: a box that opens its search panel). */
  search?: ReactNode;
  /** The button at the bottom, e.g. "List an event". */
  action?: { label: string; href: string };
  classes?: MenuClasses;
}) {
  const legal = footerColumns[0]?.links ?? [];
  return (
    <div id={MENU_ID} popover="auto" className={cx(m.sheet, c.root)} aria-label="Menu">
      <div className={cx(m.sheetBar, c.bar)}>
        {logo}
        <button
          type="button"
          popoverTarget={MENU_ID}
          popoverTargetAction="hide"
          className={cx(m.squareButton, c.close)}
          aria-label="Close menu"
        >
          <CloseIcon strokeWidth={1} />
        </button>
      </div>
      {search}
      <nav aria-label="Site">
        <ul className={cx(m.menuLinks, c.links)}>
          {SITE_NAV.map(({ id, label }) => {
            const href = siteNavHref(id, contactEmail);
            const content = (
              <>
                {label}
                <NextIcon />
              </>
            );
            return (
              <li key={id}>
                {href ? (
                  <a href={href} className={cx(m.menuLink, c.link)} aria-current={id === current ? "page" : undefined}>
                    {content}
                  </a>
                ) : (
                  <span className={cx(m.menuLink, c.link)}>{content}</span>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
      <div className={cx(m.menuBottom, c.bottom)}>
        {action && (
          <a href={action.href} className={c.button}>
            {action.label}
          </a>
        )}
        <ul className={cx(m.menuLegal, c.legal)}>
          {legal.map((link) => (
            <li key={link.label}>{link.label}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
