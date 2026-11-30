import Link from "next/link";
import s from "./FilterTabs.module.css";

export interface FilterTab {
  href: string;
  label: string;
  count?: number;
  current?: boolean;
}

// Links, not buttons: each filter is its own URL, so it can be shared and works without JS.
export function FilterTabs({ label, tabs }: { label: string; tabs: FilterTab[] }) {
  return (
    <nav aria-label={label}>
      <ul className={s.list}>
        {tabs.map((tab) => (
          <li key={tab.href}>
            <Link href={tab.href} className={s.tab} aria-current={tab.current ? "page" : undefined}>
              {tab.label}
              {tab.count !== undefined && <span className={s.count}>{tab.count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
