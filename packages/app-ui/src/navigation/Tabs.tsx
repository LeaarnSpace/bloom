import Link from "next/link";
import type { ReactNode } from "react";
import s from "./Navigation.module.css";

// Link tabs drawn as chips (Enquiries / Leads, listing filters). The current
// tab uses the selected chip style; its size never changes.
export interface TabItem {
  href: string;
  label: string;
  count?: number;
}

export function ChipTabs({ items, current, label }: { items: TabItem[]; current: string; label: string }) {
  return (
    <nav aria-label={label} className={s.tabs}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={s.tab}
          aria-current={item.href === current ? "page" : undefined}
        >
          {item.label}
          {item.count !== undefined && <span className={s.tabCount}>{item.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

// "Last 30 days ▾" style chip link used for filters.
export function ChipLink({ href, children, selected }: { href: string; children: ReactNode; selected?: boolean }) {
  return (
    <Link href={href} className={s.tab} aria-current={selected ? "true" : undefined}>
      {children}
    </Link>
  );
}
