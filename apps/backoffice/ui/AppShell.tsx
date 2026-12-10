import { SideNav } from "@bloom/app-ui";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLockup } from "./BrandLockup";
import { NavIcon, type NavIconName } from "./NavIcon";
import s from "./AppShell.module.css";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIconName;
}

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
        <Link href="/" className={s.brand} aria-label={`Bloom ${product}`}>
          <BrandLockup product={product} />
        </Link>
        {nav && <SideNav items={nav.map((item) => ({ ...item, icon: <NavIcon name={item.icon} /> }))} />}
        {account && <div className={s.account}>{account}</div>}
      </aside>
      <main className={s.main}>{children}</main>
    </div>
  );
}
