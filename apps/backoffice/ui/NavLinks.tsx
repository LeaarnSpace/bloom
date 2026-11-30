"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { NavIcon, type NavIconName } from "./NavIcon";
import s from "./NavLinks.module.css";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIconName;
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ items, label = "Main" }: { items: NavItem[]; label?: string }) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  // On narrow screens the nav is a scrolling row: keep the current page in view.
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
            <Link href={item.href} className={s.link} aria-current={isActive(pathname, item.href) ? "page" : undefined}>
              <NavIcon name={item.icon} className={s.icon} />
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
