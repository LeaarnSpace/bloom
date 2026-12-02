"use client";

import Link from "next/link";
import { useState } from "react";
import { ClickableCard, LineChart, NavIcon, type ChartDay, type LineSeries } from "@/ui";
import s from "./dashboard.module.css";

export interface ActivityView {
  key: string;
  /** Tab label. */
  label: string;
  /** Where the card goes while this view is shown. */
  href: string;
  linkLabel: string;
  series: LineSeries[];
}

// The dashboard's main chart: a few daily counts as lines, one view at a time
// (sign-ups, visits, ads). The card opens the list behind the shown view.
export function ActivityCard({ days, views, period }: { days: ChartDay[]; views: ActivityView[]; period: string }) {
  const [shown, setShown] = useState(views[0]!.key);
  const view = views.find((v) => v.key === shown) ?? views[0]!;
  return (
    <ClickableCard href={view.href} aria-labelledby="activity" className={s.activity}>
      <div className={s.cardHead}>
        <div>
          <h2 id="activity" className={s.cardTitle}>
            Activity <span className={s.cardSub}>· per day, {period}</span>
          </h2>
        </div>
        <div className={s.headTools}>
          <div className={s.segments} role="group" aria-label="Show">
            {views.map((v) => (
              <button
                key={v.key}
                type="button"
                className={s.segment}
                aria-pressed={v.key === view.key}
                onClick={() => setShown(v.key)}
              >
                {v.label}
              </button>
            ))}
          </div>
          <Link href={view.href} className={s.headLink}>
            {view.linkLabel}
            <NavIcon name="arrow" size={14} />
          </Link>
        </div>
      </div>
      <LineChart title={`${view.label}, ${period}`} days={days} series={view.series} />
    </ClickableCard>
  );
}
