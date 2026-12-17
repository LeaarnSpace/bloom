import Link from "next/link";
import type { ReactNode } from "react";
import { Sparkline } from "./Sparkline";
import type { ChartTone } from "./TrendChart";
import { cx } from "@bloom/core";
import s from "./Display.module.css";

// Summary tile (Figma 439:9493): the figure over a muted label, with an
// optional tone (a coloured marker, and the trend line's colour), a trend line
// of recent values (oldest first), the change on the previous period and a
// hint under it. With `href` the whole tile links to the list behind it.
// "compact" is the back office's flat tile: label on top, the trend line
// beside the figure, no marker.
export function StatTile({
  value,
  label,
  tone,
  trend,
  change,
  hint,
  href,
  density = "regular",
}: {
  value: ReactNode;
  label: ReactNode;
  tone?: ChartTone;
  trend?: number[];
  /** The change on the previous period. */
  change?: ReactNode;
  hint?: ReactNode;
  href?: string;
  density?: "regular" | "compact";
}) {
  const compact = density === "compact";
  const className = cx(s.stat, tone && s[`stat-${tone}`], compact && s.statCompact);
  const body = (
    <>
      <span className={s.statLabel}>
        {tone && !compact && <span className={s.statMarker} aria-hidden="true" />}
        {label}
      </span>
      <span className={s.statValue}>{value}</span>
      {trend && <Sparkline values={trend} className={s.statTrend} />}
      {change && <span className={s.statChange}>{change}</span>}
      {hint && <span className={s.statHint}>{hint}</span>}
    </>
  );
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

// A row of tiles that wraps to fit; `label` names it as a group.
export function StatRow({
  children,
  label,
  density = "regular",
}: {
  children: ReactNode;
  label?: string;
  density?: "regular" | "compact";
}) {
  return (
    <div
      className={density === "compact" ? `${s.statRow} ${s.statRowCompact}` : s.statRow}
      role={label ? "group" : undefined}
      aria-label={label}
    >
      {children}
    </div>
  );
}
