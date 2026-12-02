"use client";

import { labelIndexes, niceTicks, smoothPath } from "@bloom/app-ui";
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import s from "./LineChart.module.css";

export type LineTone = "blue" | "purple" | "amber" | "green" | "red";

export interface LineSeries {
  key: string;
  label: string;
  /** Fixed per thing counted (never by rank), so a colour always means the same series. */
  tone: LineTone;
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
const count = (n: number) => n.toLocaleString("en-NG");
const compact = new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 });

// Beside the crosshair, never over it.
const tipPlace = (x: number) =>
  x > 0.6
    ? { right: `calc(${((1 - x) * 100).toFixed(3)}% + 0.625rem)` }
    : { left: `calc(${(x * 100).toFixed(3)}% + 0.625rem)` };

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
  const [active, setActive] = useState<number | null>(null);
  const n = days.length;
  const max = Math.max(0, ...series.flatMap((l) => l.values));
  const empty = max === 0;
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1] || 1;
  const xAt = (i: number) => (n > 1 ? i / (n - 1) : 0.5);
  const yAt = (v: number) => v / top;
  const totals = series.map((l) => l.values.reduce((a, b) => a + b, 0));
  const yChars = Math.max(1, ...ticks.map((t) => compact.format(t).length));
  const first = days[0];
  const last = days[n - 1];
  const summary =
    first && last
      ? `${title}, ${first.label} to ${last.label}: ` +
        series.map((l, i) => `${l.label} ${count(totals[i]!)}`).join(", ") +
        "."
      : `${title}: no data.`;

  function pick(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const f = Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1);
    setActive(Math.round(f * (n - 1)));
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const at = active ?? n - 1;
    const keys: Record<string, number | null> = {
      ArrowLeft: at - 1,
      ArrowRight: at + 1,
      Home: 0,
      End: n - 1,
      Escape: null,
    };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const next = keys[e.key]!;
    setActive(next === null ? null : Math.min(Math.max(next, 0), n - 1));
  }

  const day = active === null ? undefined : days[active];

  return (
    <figure className={s.figure} style={{ ["--y-chars" as string]: yChars }}>
      <ul className={s.legend} aria-hidden>
        {series.map((l, i) => (
          <li key={l.key} className={s[l.tone]}>
            <span className={s.key} />
            {l.label}
            <strong>{count(totals[i]!)}</strong>
          </li>
        ))}
      </ul>

      <div className={s.chart}>
        <div
          className={s.plot}
          role="img"
          aria-label={empty ? `${title}: ${emptyText}.` : `${summary} Use the arrow keys to read each day.`}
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
            <p className={s.empty}>{emptyText}</p>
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
              <span className={s.cross} style={{ left: `${xAt(active) * 100}%` }} />
              {series.map((l) => (
                <span
                  key={l.key}
                  className={`${s.dot} ${s[l.tone]}`}
                  style={{ left: `${xAt(active) * 100}%`, bottom: `${yAt(l.values[active] ?? 0) * 100}%` }}
                />
              ))}
              <span className={s.tip} style={tipPlace(xAt(active))}>
                <span className={s.tipDay}>{day.label}</span>
                {series.map((l) => (
                  <span key={l.key} className={`${s.tipRow} ${s[l.tone]}`}>
                    <span className={s.key} />
                    {l.label}
                    <strong>{count(l.values[active] ?? 0)}</strong>
                  </span>
                ))}
              </span>
            </>
          )}
        </div>

        {n > 0 && (
          <div className={s.xAxis} aria-hidden>
            {labelIndexes(n).map((i, j, all) => (
              <span
                key={days[i]!.key}
                className={j === 0 && n > 1 ? s.xStart : j === all.length - 1 && n > 1 ? s.xEnd : undefined}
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
          ? `${day.label}: ` + series.map((l) => `${l.label} ${count(l.values[active] ?? 0)}`).join(", ")
          : ""}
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
                  {series.map((l) => (
                    <th key={l.key} scope="col">
                      {l.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {days.map((d, i) => (
                  <tr key={d.key}>
                    <td>{d.label}</td>
                    {series.map((l) => (
                      <td key={l.key}>{count(l.values[i] ?? 0)}</td>
                    ))}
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
