"use client";

import { formatCount } from "@bloom/core";
import { useId } from "react";
import { ChartTable, tipPlace, useChartCursor, ValueGrid, yLabelChars } from "./chart-parts";
import { labelIndexes, niceTicks, smoothPath } from "./chart-scale";
import c from "./Chart.module.css";
import s from "./TrendChart.module.css";

export type ChartTone = "blue" | "green" | "amber" | "red" | "purple";

export interface TrendDatum {
  key: string;
  // Short label for the axis and the tooltip, e.g. "25 Nov".
  label: string;
  value: number;
}

const AREA_FROM = 32; // More days than this read better as an area than as columns.
const VIEW_W = 1000;
const VIEW_H = 100;

// One daily series as a card-ready chart: headline total, rounded columns (or
// a smooth area for long ranges), light value gridlines, sparse dates and a
// tooltip that follows the pointer or the arrow keys. Rendered on the server;
// the script only drives the tooltip. Screen readers get a summary, the day
// under the arrow keys, and the full numbers in "Show as table".
export function TrendChart({
  title,
  valueName,
  data,
  tone = "blue",
  kind = "auto",
  emptyText,
}: {
  title: string;
  /** Plural noun for the values, e.g. "views". */
  valueName: string;
  data: TrendDatum[];
  tone?: ChartTone;
  kind?: "auto" | "columns" | "area";
  /** Shown over the empty plot when every value is 0. */
  emptyText?: string;
}) {
  const id = useId().replace(/[^\w-]/g, "");
  const n = data.length;
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const max = Math.max(0, ...data.map((d) => d.value));
  const empty = max === 0;
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1] || 1;
  const area = kind === "area" || (kind === "auto" && n >= AREA_FROM);
  // Horizontal position of day i, as a fraction of the plot width.
  const xAt = (i: number) => (area ? (n > 1 ? i / (n - 1) : 0.5) : (i + 0.5) / n);
  const yAt = (v: number) => v / top;
  const first = data[0];
  const last = data[n - 1];
  const summary =
    first && last
      ? `${title}: ${formatCount(total)} ${valueName} from ${first.label} to ${last.label}` +
        (empty ? "." : `. Highest ${formatCount(max)} on ${data.find((d) => d.value === max)!.label}.`)
      : `${title}: no data.`;
  const { active, plotProps } = useChartCursor(n, empty, (f) =>
    area ? Math.round(f * (n - 1)) : Math.min(n - 1, Math.floor(f * n)),
  );
  const current = active === null ? undefined : data[active];

  const points = data.map((d, i): [number, number] => [xAt(i) * VIEW_W, VIEW_H - yAt(d.value) * VIEW_H]);
  const line = smoothPath(points);

  return (
    <figure className={`${s.figure} ${s[tone]}`} style={{ ["--y-chars" as string]: yLabelChars(ticks) }}>
      <figcaption className={s.head}>
        <span className={s.title}>{title}</span>
        <span className={s.total}>
          {formatCount(total)}
          <span className={s.totalUnit}> {valueName}</span>
        </span>
      </figcaption>

      <div className={c.chart}>
        <div
          className={`${s.plot} ${active !== null ? s.hasActive : ""}`}
          role="img"
          aria-label={empty ? summary : `${summary} Use the arrow keys to read each day.`}
          {...plotProps}
        >
          <ValueGrid ticks={ticks} empty={empty} yAt={yAt} />

          {empty ? (
            <p className={c.empty}>{emptyText ?? `No ${valueName} in this period`}</p>
          ) : area ? (
            <svg className={s.area} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio="none" aria-hidden>
              <defs>
                <linearGradient id={`fill-${id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`${line} L${VIEW_W} ${VIEW_H} L0 ${VIEW_H} Z`} fill={`url(#fill-${id})`} />
              <path d={line} className={s.line} vectorEffect="non-scaling-stroke" />
            </svg>
          ) : (
            <div className={s.columns}>
              {data.map((d, i) => (
                <span key={d.key} className={`${s.slot} ${i === active ? s.on : ""}`}>
                  <span className={s.column} style={{ height: `${yAt(d.value) * 100}%` }} />
                </span>
              ))}
            </div>
          )}

          {current && active !== null && (
            <>
              {area && (
                <>
                  <span className={c.cross} style={{ left: `${xAt(active) * 100}%` }} />
                  <span
                    className={c.dot}
                    style={{ left: `${xAt(active) * 100}%`, bottom: `${yAt(current.value) * 100}%` }}
                  />
                </>
              )}
              <span className={c.tip} style={tipPlace(xAt(active), area ? 0 : 0.5 / n)}>
                <span className={c.tipDay}>{current.label}</span>
                <span className={s.tipValue}>
                  <span className={s.swatch} />
                  {valueName.charAt(0).toUpperCase() + valueName.slice(1)}
                  <strong>{formatCount(current.value)}</strong>
                </span>
              </span>
            </>
          )}
        </div>

        {n > 0 && (
          <div className={c.xAxis} aria-hidden>
            {labelIndexes(n).map((i, j, all) => (
              <span
                key={data[i]!.key}
                className={
                  n > 7 && j === 0 ? c.xStart : n > 7 && j === all.length - 1 ? c.xEnd : j % 2 ? c.xOdd : undefined
                }
                style={{ left: `${xAt(i) * 100}%` }}
              >
                {data[i]!.label}
              </span>
            ))}
          </div>
        )}
      </div>

      <span className="visually-hidden" aria-live="polite">
        {current ? `${current.label}, ${title}: ${formatCount(current.value)}` : ""}
      </span>

      {!empty && (
        <ChartTable
          title={title}
          days={data}
          columns={[{ key: "value", label: valueName, values: data.map((d) => d.value) }]}
        />
      )}
    </figure>
  );
}
