import s from "./Change.module.css";

const count = (n: number) => n.toLocaleString("en-NG");

// "▲ 67% vs prev. 30 days": how a count moved on the period before. Green up,
// red down, grey when unchanged; the arrow and words carry the direction too,
// so colour is never the only cue. From nothing there's no percentage, so it
// reads "▲ none in prev. 30 days". Screen readers hear what's counted and both
// numbers.
export function Change({
  current,
  previous,
  what,
  period,
}: {
  current: number;
  previous: number;
  /** What's counted, for screen readers, e.g. "new providers". */
  what: string;
  /** The length of each period, e.g. "30 days". */
  period: string;
}) {
  const diff = current - previous;
  const way = diff > 0 ? "up" : diff < 0 ? "down" : "flat";
  const ratio = previous > 0 ? Math.abs(diff) / previous : null;
  const percent = ratio === null ? null : `${(ratio * 100).toFixed(ratio < 0.1 ? 1 : 0).replace(/\.0$/, "")}%`;
  const shown = way === "flat" ? "no change" : percent;
  const said =
    `${what}: ${count(current)}, ` +
    (way === "flat"
      ? `the same as the previous ${period}`
      : `${percent ? `${way} ${percent}` : "up"} from ${count(previous)} in the previous ${period}`);
  return (
    <span className={s.change}>
      <span className={s[way]} aria-hidden>
        {way === "up" ? "▲" : way === "down" ? "▼" : "–"} {shown}
      </span>
      <span className={s.vs} aria-hidden>
        {shown ? "vs" : "none in"} prev. {period}
      </span>
      <span className="visually-hidden">{said}</span>
    </span>
  );
}
