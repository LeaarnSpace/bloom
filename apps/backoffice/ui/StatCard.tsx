import { StatRow, StatTile, type ChartTone } from "@bloom/app-ui";
import type { ReactNode } from "react";

export type StatTone = ChartTone;

export function StatGrid({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <StatRow label={label} density="compact">
      {children}
    </StatRow>
  );
}

// The shared stat tile, compact: a number with its label; optionally a trend
// line (in the tone's colour), its change on the previous period, a hint and a
// link to the list behind it.
export function StatCard({
  tone = "blue",
  ...props
}: { tone?: StatTone; label: string } & Omit<Parameters<typeof StatTile>[0], "density" | "tone" | "label">) {
  return <StatTile density="compact" tone={tone} {...props} />;
}
