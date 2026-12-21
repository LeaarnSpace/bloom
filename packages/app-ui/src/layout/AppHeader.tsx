import Link from "next/link";
import type { ReactNode } from "react";
import { BloomLogo } from "../brand/Brand";
import { NavLinks, type NavItem } from "./NavLinks";
import s from "./Layout.module.css";

// Figma "Header / Provider" (436:5 instance 851:17043): 84px bar with a bottom
// rule; wordmark, uppercase primary nav, and right-hand actions. Below 1024
// the nav and actions fold into `menu` (Figma "Nav - mobile 2", 3268:52734):
// the logo, the design toggle and the menu button stay. Every design draws the
// same sizes (only colours change), so nothing moves when the design changes.
export function AppHeader({
  homeHref = "/",
  nav,
  actions,
  toggle,
  menu,
}: {
  homeHref?: string;
  nav?: NavItem[];
  actions?: ReactNode;
  /** The design toggle, kept in view at every width. */
  toggle?: ReactNode;
  /** The phone and tablet menu: its button and panel. */
  menu: ReactNode;
}) {
  return (
    <header className={s.header}>
      <div className={s.headerInner}>
        <HeaderLogo href={homeHref} />
        {nav && nav.length > 0 && <NavLinks items={nav} />}
        <div className={s.headerEnd}>
          {toggle}
          {actions && <div className={s.headerActions}>{actions}</div>}
          <div className={s.headerMenu}>{menu}</div>
        </div>
      </div>
    </header>
  );
}

/** The header's logo link; the phone menu draws it in the same place. */
export function HeaderLogo({ href }: { href: string }) {
  return (
    <Link href={href} className={s.logo} aria-label="Bloom home">
      <BloomLogo />
    </Link>
  );
}

// 14px semibold header link ("View public profile", "Help", "Log in").
// `boxed` gives it a 40px pill box, outlined only in designs that draw one.
export function HeaderLink({
  href,
  children,
  external,
  boxed,
}: {
  href: string;
  children: ReactNode;
  external?: boolean;
  boxed?: boolean;
}) {
  const props = external ? { target: "_blank", rel: "noreferrer" } : {};
  return (
    <Link href={href} className={boxed ? `${s.headerLink} ${s.headerLinkBoxed}` : s.headerLink} {...props}>
      {children}
    </Link>
  );
}
