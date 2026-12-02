import { Sparkline } from "@bloom/app-ui";
import Link from "next/link";
import type { ReactNode } from "react";
import s from "./StatCard.module.css";

export type StatTone = "blue" | "amber" | "green" | "red" | "purple";

export function StatGrid({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className={s.grid} role={label ? "group" : undefined} aria-label={label}>
      {children}
    </div>
  );
}

// A number with its label; optionally a trend line (in the tone's colour), its
// change on the previous period, a hint and a link to the list behind it.
export function StatCard({
  value,
  label,
  href,
  hint,
  change,
  tone = "blue",
  trend,
}: {
  value: ReactNode;
  label: string;
  href?: string;
  hint?: ReactNode;
  /** The change on the previous period, e.g. <Change />. */
  change?: ReactNode;
  tone?: StatTone;
  /** Values over time, oldest first, for the sparkline. */
  trend?: number[];
}) {
  const body = (
    <>
      <span className={s.head}>
        <span className={s.label}>{label}</span>
      </span>
      <span className={s.value}>{value}</span>
      {trend && <Sparkline values={trend} className={s.trend} />}
      {change && <span className={s.change}>{change}</span>}
      {hint && <span className={s.hint}>{hint}</span>}
    </>
  );
  const className = `${s.card} ${s[tone]}`;
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
