"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "./Layout.module.css";
import { isCurrentPath } from "./nav-current";

export interface NavItem {
  href: string;
  label: string;
}

// Primary nav. The current section is marked with aria-current and an
// underline (not drawn in Figma; chosen so the text never shifts).
export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className={s.nav} aria-label="Primary">
      {items.map((item) => {
        const current = isCurrentPath(pathname, item.href);
        return (
          <Link key={item.href} href={item.href} className={s.navLink} aria-current={current ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
