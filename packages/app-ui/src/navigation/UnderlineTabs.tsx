import Link from "next/link";
import type { TabItem } from "./Tabs";
import s from "./Navigation.module.css";

// Figma text tabs under the enquiries summary ("New (3)  Awaiting parent …",
// 439:9493): the current tab is dark with an underline. Weight is the same in
// both states, so labels never shift.
export function UnderlineTabs({ items, current, label }: { items: TabItem[]; current: string; label: string }) {
  return (
    <nav aria-label={label} className={s.utabs}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={s.utab}
          aria-current={item.href === current ? "page" : undefined}
        >
          {item.label}
          {item.count !== undefined && ` (${item.count})`}
        </Link>
      ))}
    </nav>
  );
}
