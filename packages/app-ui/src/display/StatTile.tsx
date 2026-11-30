import type { ReactNode } from "react";
import { Sparkline } from "./Sparkline";
import type { ChartTone } from "./TrendChart";
import s from "./Display.module.css";

// Summary tile (Figma 439:9493): the figure over a muted label, with an
// optional tone (a coloured marker, and the trend line's colour), a trend line
// of recent values (oldest first) and a hint under it.
export function StatTile({
  value,
  label,
  tone,
  trend,
  hint,
}: {
  value: ReactNode;
  label: ReactNode;
  tone?: ChartTone;
  trend?: number[];
  hint?: ReactNode;
}) {
  return (
    <div className={`${s.stat} ${tone ? s[`stat-${tone}`] : ""}`}>
      <span className={s.statLabel}>
        {tone && <span className={s.statMarker} aria-hidden="true" />}
        {label}
      </span>
      <span className={s.statValue}>{value}</span>
      {trend && <Sparkline values={trend} className={s.statTrend} />}
      {hint && <span className={s.statHint}>{hint}</span>}
    </div>
  );
}

export function StatRow({ children }: { children: ReactNode }) {
  return <div className={s.statRow}>{children}</div>;
}
