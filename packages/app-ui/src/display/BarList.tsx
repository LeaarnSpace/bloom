import { formatCount } from "@bloom/core";
import type { ReactNode } from "react";
import type { ChartTone } from "./TrendChart";
import s from "./BarList.module.css";

export interface BarListItem {
  key: string;
  label: ReactNode;
  value: number;
  /** Optional text after the value, e.g. "38% of views". */
  note?: ReactNode;
}

// Ranked horizontal bars: a label and its count on one line, a rounded bar
// under it scaled to the largest item. Plain text throughout, so it reads in
// order without a table; the bars are decorative.
export function BarList({
  items,
  tone = "blue",
  label,
  emptyText = "Nothing to show yet",
}: {
  items: BarListItem[];
  tone?: ChartTone;
  /** Accessible name for the list. */
  label?: string;
  emptyText?: string;
}) {
  const max = Math.max(0, ...items.map((i) => i.value));
  if (items.length === 0) return <p className={s.empty}>{emptyText}</p>;
  return (
    <ul className={`${s.list} ${s[tone]}`} aria-label={label}>
      {items.map((item) => (
        <li key={item.key} className={s.item}>
          <span className={s.label}>{item.label}</span>
          <span className={s.value}>
            {formatCount(item.value)}
            {item.note && <span className={s.note}> · {item.note}</span>}
          </span>
          <span className={s.track} aria-hidden="true">
            <span className={s.bar} style={{ width: max ? `${(item.value / max) * 100}%` : 0 }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
