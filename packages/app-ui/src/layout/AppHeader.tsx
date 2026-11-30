import Link from "next/link";
import type { ReactNode } from "react";
import { BloomWordmark } from "../brand/Brand";
import { NavLinks, type NavItem } from "./NavLinks";
import s from "./Layout.module.css";

// Figma "Header / Provider" (436:5 instance 851:17043): 84px white bar with a
// bottom rule; wordmark, uppercase primary nav, and right-hand actions.
export function AppHeader({
  homeHref = "/",
  nav,
  actions,
}: {
  homeHref?: string;
  nav?: NavItem[];
  actions?: ReactNode;
}) {
  return (
    <header className={s.header}>
      <div className={s.headerInner}>
        <Link href={homeHref} className={s.logo} aria-label="Bloom home">
          <BloomWordmark />
        </Link>
        {nav && nav.length > 0 && <NavLinks items={nav} />}
        {actions && <div className={s.headerActions}>{actions}</div>}
      </div>
    </header>
  );
}

// 14px semibold header link ("View public profile", "Help", "Log in").
// `optional` links are hidden on narrow phones to keep the header on one row.
export function HeaderLink({
  href,
  children,
  external,
  optional,
}: {
  href: string;
  children: ReactNode;
  external?: boolean;
  optional?: boolean;
}) {
  const props = external ? { target: "_blank", rel: "noreferrer" } : {};
  return (
    <Link href={href} className={s.headerLink} data-optional={optional || undefined} {...props}>
      {children}
    </Link>
  );
}
