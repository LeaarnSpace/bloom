"use client";

import { formatCount } from "@bloom/core";
import { ChartTable, tipPlace, useChartCursor, ValueGrid, yLabelChars } from "./chart-parts";
import { labelIndexes, niceTicks, smoothPath } from "./chart-scale";
import type { ChartTone } from "./TrendChart";
import c from "./Chart.module.css";
import s from "./LineChart.module.css";

export interface LineSeries {
  key: string;
  label: string;
  /** Fixed per thing counted (never by rank), so a colour always means the same series. */
  tone: ChartTone;
  /** One value per day in `days`, oldest first. */
  values: number[];
}

export interface ChartDay {
  key: string;
  /** Short label for the axis and the tooltip, e.g. "25 Nov". */
  label: string;
}

const VIEW_W = 1000;
const VIEW_H = 100;

// Several daily counts on one axis, as 2px lines: a legend with each total,
// light gridlines, sparse dates, and a crosshair whose tooltip lists every
// series for the day (pointer or arrow keys). "Show as table" has the numbers.
export function LineChart({
  title,
  days,
  series,
  emptyText = "Nothing recorded in this period",
}: {
  /** Names the chart for screen readers and the table. */
  title: string;
  days: ChartDay[];
  series: LineSeries[];
  emptyText?: string;
}) {
  const n = days.length;
  const max = Math.max(0, ...series.flatMap((l) => l.values));
  const empty = max === 0;
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1] || 1;
  const xAt = (i: number) => (n > 1 ? i / (n - 1) : 0.5);
  const yAt = (v: number) => v / top;
  const totals = series.map((l) => l.values.reduce((a, b) => a + b, 0));
  const first = days[0];
  const last = days[n - 1];
  const summary =
    first && last
      ? `${title}, ${first.label} to ${last.label}: ` +
        series.map((l, i) => `${l.label} ${formatCount(totals[i]!)}`).join(", ") +
        "."
      : `${title}: no data.`;
  const { active, plotProps } = useChartCursor(n, empty, (f) => Math.round(f * (n - 1)));
  const day = active === null ? undefined : days[active];

  return (
    <figure className={s.figure} style={{ ["--y-chars" as string]: yLabelChars(ticks) }}>
      <ul className={s.legend} aria-hidden>
        {series.map((l, i) => (
          <li key={l.key} className={s[l.tone]}>
            <span className={s.key} />
            {l.label}
            <strong>{formatCount(totals[i]!)}</strong>
          </li>
        ))}
      </ul>

      <div className={c.chart}>
        <div
          className={s.plot}
          role="img"
          aria-label={empty ? `${title}: ${emptyText}.` : `${summary} Use the arrow keys to read each day.`}
          {...plotProps}
        >
          <ValueGrid ticks={ticks} empty={empty} yAt={yAt} />

          {empty ? (
            <p className={`${c.empty} ${s.empty}`}>{emptyText}</p>
          ) : (
            <svg className={s.lines} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio="none" aria-hidden>
              {series.map((l) => (
                <path
                  key={l.key}
                  className={`${s.line} ${s[l.tone]}`}
                  vectorEffect="non-scaling-stroke"
                  d={smoothPath(l.values.map((v, i): [number, number] => [xAt(i) * VIEW_W, VIEW_H - yAt(v) * VIEW_H]))}
                />
              ))}
            </svg>
          )}

          {day && active !== null && (
            <>
              <span className={c.cross} style={{ left: `${xAt(active) * 100}%` }} />
              {series.map((l) => (
                <span
                  key={l.key}
                  className={`${c.dot} ${s[l.tone]}`}
                  style={{ left: `${xAt(active) * 100}%`, bottom: `${yAt(l.values[active] ?? 0) * 100}%` }}
                />
              ))}
              <span className={c.tip} style={tipPlace(xAt(active))}>
                <span className={c.tipDay}>{day.label}</span>
                {series.map((l) => (
                  <span key={l.key} className={`${s.tipRow} ${s[l.tone]}`}>
                    <span className={s.key} />
                    {l.label}
                    <strong>{formatCount(l.values[active] ?? 0)}</strong>
                  </span>
                ))}
              </span>
            </>
          )}
        </div>

        {n > 0 && (
          <div className={c.xAxis} aria-hidden>
            {labelIndexes(n).map((i, j, all) => (
              <span
                key={days[i]!.key}
                className={j === 0 && n > 1 ? c.xStart : j === all.length - 1 && n > 1 ? c.xEnd : undefined}
                style={{ left: `${xAt(i) * 100}%` }}
              >
                {days[i]!.label}
              </span>
            ))}
          </div>
        )}
      </div>

      <span className="visually-hidden" aria-live="polite">
        {day && active !== null
          ? `${day.label}: ` + series.map((l) => `${l.label} ${formatCount(l.values[active] ?? 0)}`).join(", ")
          : ""}
      </span>

      {!empty && (
        <ChartTable
          title={title}
          days={days}
          columns={series.map((l) => ({ key: l.key, label: l.label, values: l.values }))}
        />
      )}
    </figure>
  );
}
