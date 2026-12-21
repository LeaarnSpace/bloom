import Link from "next/link";
import s from "./Navigation.module.css";

// Link tabs drawn as chips (Enquiries / Leads, listing filters). The current
// tab uses the selected chip style; its size never changes.
export interface TabItem {
  href: string;
  label: string;
  count?: number;
}

// `keepScroll`: filters that only swap the results below keep the scroll position.
export function ChipTabs({
  items,
  current,
  label,
  keepScroll,
}: {
  items: TabItem[];
  current: string;
  label: string;
  keepScroll?: boolean;
}) {
  return (
    <nav aria-label={label} className={s.tabs}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          scroll={keepScroll ? false : undefined}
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
