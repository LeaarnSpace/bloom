import Link from "next/link";
import { ClickableCard, NavIcon } from "@/ui";
import { formatCount } from "@/lib/format";
import s from "./dashboard.module.css";

export type StatusTone = "green" | "amber" | "red" | "grey";

export interface StatusRow {
  key: string;
  label: string;
  count: number;
  href: string;
  tone: StatusTone;
}

// How many records sit in each status: one bar split by status (2px gaps),
// then each status with its count in a row that wraps, each linking to that filtered list. Every
// status is named beside its colour, so colour is never the only cue.
export function StatusCard({ id, title, href, rows }: { id: string; title: string; href: string; rows: StatusRow[] }) {
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  return (
    <ClickableCard href={href} aria-labelledby={id} className={s.status}>
      <div className={s.cardHead}>
        <h2 id={id} className={s.cardTitle}>
          {title} <span className={s.cardSub}>· {formatCount(total)}</span>
        </h2>
        <Link href={href} className={s.headLink}>
          View all
          <NavIcon name="arrow" size={14} />
        </Link>
      </div>
      <div className={s.statusBar} aria-hidden>
        {total === 0 ? (
          <span className={s.statusEmpty} />
        ) : (
          rows
            .filter((r) => r.count > 0)
            .map((r) => <span key={r.key} className={s[r.tone]} style={{ flexGrow: r.count }} />)
        )}
      </div>
      <ul className={s.statusRows}>
        {rows.map((r) => (
          <li key={r.key}>
            <Link href={r.href} className={s.statusRow}>
              <span className={`${s.statusDot} ${s[r.tone]}`} />
              {r.label}
              <strong>{formatCount(r.count)}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </ClickableCard>
  );
}
