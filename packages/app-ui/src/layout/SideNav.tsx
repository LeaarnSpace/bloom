"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { isCurrentPath } from "./nav-current";
import s from "./SideNav.module.css";

export interface SideNavItem {
  href: string;
  label: string;
  icon?: ReactNode;
}

// Sidebar navigation (back office): icon and label per link, the current page
// a raised pill with an accent bar. On narrow screens it becomes one scrolling
// row that keeps the current page in view. Colours come from the app's
// --sidebar-* and --accent tokens.
export function SideNav({ items, label = "Main" }: { items: SideNavItem[]; label?: string }) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !current || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);
  return (
    <nav aria-label={label} className={s.nav} ref={navRef}>
      <ul className={s.list}>
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className={s.link}
              aria-current={isCurrentPath(pathname, item.href) ? "page" : undefined}
            >
              {item.icon && <span className={s.icon}>{item.icon}</span>}
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
