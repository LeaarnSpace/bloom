import { smoothPath } from "./chart-scale";
import s from "./Sparkline.module.css";

// A small trend line for stat tiles. Decorative: the tile states the number,
// and the full series is on the page it links to.
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2) return null;
  const width = 120;
  const height = 36;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const line = smoothPath(
    values.map((v, i): [number, number] => [
      (i / (values.length - 1)) * width,
      height - 3 - ((v - min) / span) * (height - 6),
    ]),
  );
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={`${s.spark} ${className ?? ""}`}
      aria-hidden
      focusable="false"
    >
      <path d={`${line} L${width} ${height} L0 ${height} Z`} className={s.area} />
      <path d={line} className={s.line} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
