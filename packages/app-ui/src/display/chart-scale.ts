// Pure helpers for the charts: a "nice" value axis, sparse date ticks and a
// smooth line that never overshoots its points (so counts never dip below 0).

// 0 to a round number at or above `max`, in 1 / 2 / 5 steps; whole numbers only,
// since every chart here counts things.
export function niceTicks(max: number, target = 4): number[] {
  if (max <= 0) return [0];
  const rough = max / target;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude);
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  return ticks;
}

// Indexes to label on the date axis: every day for a week, otherwise four
// evenly spaced days including the first and the last.
export function labelIndexes(count: number): number[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i);
  const last = count - 1;
  return [...new Set([0, Math.round(last / 3), Math.round((2 * last) / 3), last])];
}

// Monotone cubic (Fritsch–Carlson) path through points, as SVG commands.
export function smoothPath(points: [number, number][]): string {
  const n = points.length;
  if (n === 0) return "";
  const [x0, y0] = points[0]!;
  if (n === 1) return `M${x0} ${y0}`;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1]![0] - points[i]![0]);
    slope.push((points[i + 1]![1] - points[i]![1]) / dx[i]!);
  }
  const tangent: number[] = [slope[0]!];
  for (let i = 1; i < n - 1; i++) {
    const a = slope[i - 1]!;
    const b = slope[i]!;
    tangent.push(
      a * b <= 0 ? 0 : (3 * (dx[i - 1]! + dx[i]!)) / ((2 * dx[i]! + dx[i - 1]!) / a + (dx[i]! + 2 * dx[i - 1]!) / b),
    );
  }
  tangent.push(slope[n - 2]!);
  let d = `M${x0.toFixed(2)} ${y0.toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const [xa, ya] = points[i]!;
    const [xb, yb] = points[i + 1]!;
    const h = dx[i]! / 3;
    d += ` C${(xa + h).toFixed(2)} ${(ya + tangent[i]! * h).toFixed(2)} ${(xb - h).toFixed(2)} ${(yb - tangent[i + 1]! * h).toFixed(2)} ${xb.toFixed(2)} ${yb.toFixed(2)}`;
  }
  return d;
}
