import Link from "next/link";
import type { ReactNode } from "react";
import { NavLinks, type NavItem } from "./NavLinks";
import s from "./AppShell.module.css";

// The signed-in frame: a dark sidebar (brand, navigation, account) beside the
// page on wide screens; a top bar with a scrolling nav row on narrow ones.
// Without `nav` (signed out) only the brand shows.
export function AppShell({
  product,
  nav,
  account,
  children,
}: {
  product: string;
  nav?: NavItem[];
  /** The signed-in person and sign-out, at the bottom of the sidebar. */
  account?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={nav ? s.shell : s.bare}>
      <aside className={s.sidebar}>
        <Link href="/" className={s.brand}>
          <span className={s.mark} aria-hidden>
            B
          </span>
          <span className={s.brandText}>
            <span className={s.wordmark}>Bloom</span>
            <span className={s.product}>{product}</span>
          </span>
        </Link>
        {nav && <NavLinks items={nav} />}
        {account && <div className={s.account}>{account}</div>}
      </aside>
      <main className={s.main}>{children}</main>
    </div>
  );
}
