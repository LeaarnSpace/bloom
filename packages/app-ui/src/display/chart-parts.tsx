import { useState, type KeyboardEvent, type PointerEvent } from "react";
import s from "./Chart.module.css";

// Pieces shared by TrendChart and LineChart: number formats, the value grid,
// the tooltip position, the pointer / arrow-key cursor and "Show as table".

export const count = (n: number) => n.toLocaleString("en-NG");
export const compact = new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 });

// Characters in the longest value label, to size the gutter beside the plot.
export const yLabelChars = (ticks: number[]) => Math.max(1, ...ticks.map((t) => compact.format(t).length));

// Beside the active day, never over it: to its right, or to its left in the
// right part of the plot. `half` is half a column, as a fraction of the plot.
export function tipPlace(x: number, half = 0) {
  const gap = "0.625rem";
  return x > 0.6
    ? { right: `calc(${((1 - x + half) * 100).toFixed(3)}% + ${gap})` }
    : { left: `calc(${((x + half) * 100).toFixed(3)}% + ${gap})` };
}

const KEY_MOVES: Record<string, (at: number, n: number) => number | null> = {
  ArrowLeft: (at) => at - 1,
  ArrowRight: (at) => at + 1,
  Home: () => 0,
  End: (_, n) => n - 1,
  Escape: () => null,
};

// The day under the pointer or the arrow keys. `indexAt` turns a fraction of
// the plot's width into a day. Returns the active day and the plot's props.
export function useChartCursor(n: number, empty: boolean, indexAt: (fraction: number) => number) {
  const [active, setActive] = useState<number | null>(null);

  function pick(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    setActive(indexAt(Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1)));
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const move = KEY_MOVES[e.key];
    if (!move) return;
    e.preventDefault();
    const next = move(active ?? n - 1, n);
    setActive(next === null ? null : Math.min(Math.max(next, 0), n - 1));
  }

  const plotProps = {
    tabIndex: empty || n === 0 ? undefined : 0,
    onPointerMove: empty ? undefined : pick,
    onPointerDown: empty ? undefined : pick,
    onPointerLeave: () => setActive(null),
    onKeyDown: empty ? undefined : onKeyDown,
    onFocus: () => !empty && setActive((a) => a ?? n - 1),
    onBlur: () => setActive(null),
  };
  return { active, plotProps };
}

// Value gridlines with their labels; only the 0 line when there's nothing to show.
export function ValueGrid({ ticks, empty, yAt }: { ticks: number[]; empty: boolean; yAt: (v: number) => number }) {
  return (empty ? [0] : ticks).map((t) => (
    <div key={t} className={s.grid} style={{ bottom: `${yAt(t) * 100}%` }}>
      {!empty && <span className={s.yLabel}>{compact.format(t)}</span>}
    </div>
  ));
}

export interface TableColumn {
  key: string;
  label: string;
  values: number[];
}

// The numbers behind the chart, one row per day.
export function ChartTable({
  title,
  days,
  columns,
}: {
  title: string;
  days: { key: string; label: string }[];
  columns: TableColumn[];
}) {
  return (
    <details className={s.details}>
      <summary>Show as table</summary>
      <div className={s.tableWrap}>
        <table>
          <caption className="visually-hidden">{title}</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              {columns.map((c) => (
                <th key={c.key} scope="col">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((d, i) => (
              <tr key={d.key}>
                <td>{d.label}</td>
                {columns.map((c) => (
                  <td key={c.key}>{count(c.values[i] ?? 0)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
