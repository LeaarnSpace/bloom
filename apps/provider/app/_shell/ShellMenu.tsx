"use client";

import { HeaderLogo, isCurrentPath, type NavItem } from "@bloom/app-ui";
import { cx } from "@bloom/core";
import { CloseIcon, MENU_ID, MenuButton, NextIcon, panelStyles } from "@bloom/designs/menu";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import m from "./shell-menu.module.css";

export interface MenuLink {
  href: string;
  label: string;
  /** Opens in a new tab, marked with ↗. */
  external?: boolean;
}

// The phone and tablet menu (Figma "Nav - mobile 2", menu open: 3324:536): the
// header's top bar (logo, design toggle, close), the primary nav, the header
// links, an optional "Log out", then `children` (the plan and account cards).
// A popover over the whole screen, like the main site's menu, so it opens and
// closes without JavaScript; the script only closes it after a navigation.
export function ShellMenu({
  homeHref,
  toggle,
  nav,
  links,
  signOut,
  children,
}: {
  homeHref: string;
  toggle: ReactNode;
  nav: NavItem[];
  links: MenuLink[];
  signOut?: () => Promise<void>;
  children?: ReactNode;
}) {
  const pathname = usePathname();
  useEffect(() => {
    document.getElementById(MENU_ID)?.hidePopover();
  }, [pathname]);

  return (
    <>
      <MenuButton className={m.squareButton} />
      <div id={MENU_ID} popover="auto" className={cx(panelStyles.sheet, m.sheet)} aria-label="Menu">
        <div className={m.bar}>
          <HeaderLogo href={homeHref} />
          <div className={m.barEnd}>
            {toggle}
            <button
              type="button"
              popoverTarget={MENU_ID}
              popoverTargetAction="hide"
              className={cx(panelStyles.squareButton, m.squareButton)}
              aria-label="Close menu"
            >
              <CloseIcon strokeWidth={1.5} />
            </button>
          </div>
        </div>
        <div className={m.body}>
          {nav.length > 0 && (
            <nav aria-label="Primary">
              <ul className={m.group}>
                {nav.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={m.navLink}
                      aria-current={isCurrentPath(pathname, item.href) ? "page" : undefined}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <ul className={m.group}>
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={m.row}
                  {...(link.external && { target: "_blank", rel: "noreferrer" })}
                >
                  {link.label}
                  {link.external ? <ExternalIcon /> : <NextIcon />}
                </Link>
              </li>
            ))}
            {signOut && (
              <li>
                <form action={signOut}>
                  <button type="submit" className={cx(m.row, m.danger)}>
                    Log out
                    <NextIcon />
                  </button>
                </form>
              </li>
            )}
          </ul>
          {children && <div className={m.cards}>{children}</div>}
        </div>
      </div>
    </>
  );
}

/** A bordered row at the bottom of the menu (Figma "Plan row", account row). */
export function MenuCard({ href, children, end }: { href: string; children: ReactNode; end?: ReactNode }) {
  return (
    <Link href={href} className={m.card}>
      <span className={m.cardStart}>{children}</span>
      <span className={m.cardEnd}>
        {end}
        <NextIcon />
      </span>
    </Link>
  );
}

// Arrow up and to the right: the link opens in a new tab.
function ExternalIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M5.25 12.75 12.75 5.25M6.75 5.25h6v6" />
    </svg>
  );
}
