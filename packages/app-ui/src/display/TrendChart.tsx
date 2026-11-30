"use client";

import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import { labelIndexes, niceTicks, smoothPath } from "./chart-scale";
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

const count = (n: number) => n.toLocaleString("en-NG");

// Beside the active day, never over it: to its right, or to its left in the
// right part of the plot. `half` is half a column, as a fraction of the plot.
function tipPlace(x: number, half: number) {
  const gap = "0.625rem";
  return x > 0.6
    ? { right: `calc(${((1 - x + half) * 100).toFixed(3)}% + ${gap})` }
    : { left: `calc(${((x + half) * 100).toFixed(3)}% + ${gap})` };
}
const compact = new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 });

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
  const [active, setActive] = useState<number | null>(null);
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
  const yLabelChars = Math.max(1, ...ticks.map((t) => compact.format(t).length));
  const first = data[0];
  const last = data[n - 1];
  const summary =
    first && last
      ? `${title}: ${count(total)} ${valueName} from ${first.label} to ${last.label}` +
        (empty ? "." : `. Highest ${count(max)} on ${data.find((d) => d.value === max)!.label}.`)
      : `${title}: no data.`;
  const current = active === null ? undefined : data[active];

  function pick(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const f = Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1);
    setActive(area ? Math.round(f * (n - 1)) : Math.min(n - 1, Math.floor(f * n)));
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const at = active ?? n - 1;
    const next =
      e.key === "ArrowLeft"
        ? at - 1
        : e.key === "ArrowRight"
          ? at + 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : e.key === "Escape"
                ? null
                : undefined;
    if (next === undefined) return;
    e.preventDefault();
    setActive(next === null ? null : Math.min(Math.max(next, 0), n - 1));
  }

  const points = data.map((d, i): [number, number] => [xAt(i) * VIEW_W, VIEW_H - yAt(d.value) * VIEW_H]);
  const line = smoothPath(points);

  return (
    <figure className={`${s.figure} ${s[tone]}`} style={{ ["--y-chars" as string]: yLabelChars }}>
      <figcaption className={s.head}>
        <span className={s.title}>{title}</span>
        <span className={s.total}>
          {count(total)}
          <span className={s.totalUnit}> {valueName}</span>
        </span>
      </figcaption>

      <div className={s.chart}>
        <div
          className={`${s.plot} ${active !== null ? s.hasActive : ""}`}
          role="img"
          aria-label={empty ? summary : `${summary} Use the arrow keys to read each day.`}
          tabIndex={empty || n === 0 ? undefined : 0}
          onPointerMove={empty ? undefined : pick}
          onPointerDown={empty ? undefined : pick}
          onPointerLeave={() => setActive(null)}
          onKeyDown={empty ? undefined : onKey}
          onFocus={() => !empty && setActive((a) => a ?? n - 1)}
          onBlur={() => setActive(null)}
        >
          {(empty ? [0] : ticks).map((t) => (
            <div key={t} className={s.grid} style={{ bottom: `${yAt(t) * 100}%` }}>
              {!empty && <span className={s.yLabel}>{compact.format(t)}</span>}
            </div>
          ))}

          {empty ? (
            <p className={s.empty}>{emptyText ?? `No ${valueName} in this period`}</p>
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
                  <span className={s.cross} style={{ left: `${xAt(active) * 100}%` }} />
                  <span
                    className={s.dot}
                    style={{ left: `${xAt(active) * 100}%`, bottom: `${yAt(current.value) * 100}%` }}
                  />
                </>
              )}
              <span className={s.tip} style={tipPlace(xAt(active), area ? 0 : 0.5 / n)}>
                <span className={s.tipDay}>{current.label}</span>
                <span className={s.tipValue}>
                  <span className={s.swatch} />
                  {valueName.charAt(0).toUpperCase() + valueName.slice(1)}
                  <strong>{count(current.value)}</strong>
                </span>
              </span>
            </>
          )}
        </div>

        {n > 0 && (
          <div className={s.xAxis} aria-hidden>
            {labelIndexes(n).map((i, j, all) => (
              <span
                key={data[i]!.key}
                className={
                  n > 7 && j === 0 ? s.xStart : n > 7 && j === all.length - 1 ? s.xEnd : j % 2 ? s.xOdd : undefined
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
        {current ? `${current.label}, ${title}: ${count(current.value)}` : ""}
      </span>

      {!empty && (
        <details className={s.details}>
          <summary>Show as table</summary>
          <div className={s.tableWrap}>
            <table>
              <caption className="visually-hidden">{title}</caption>
              <thead>
                <tr>
                  <th scope="col">Day</th>
                  <th scope="col">{valueName}</th>
                </tr>
              </thead>
              <tbody>
                {data.map((d) => (
                  <tr key={d.key}>
                    <td>{d.label}</td>
                    <td>{count(d.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
}
