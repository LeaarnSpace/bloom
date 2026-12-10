import type { ReactNode } from "react";
import s from "./Display.module.css";

// Figma "Pill": 11px semibold on a tinted capsule (status chips, plan badges).
// The "-soft" tones keep ink text on a pale fill (back-office statuses).
export type PillTone =
  | "success"
  | "warning"
  | "info"
  | "pro"
  | "danger"
  | "danger-soft"
  | "neutral"
  | "neutral-soft"
  | "selected"
  | "outline";

// "compact": the back office's slimmer chip, which ignores a surrounding eyebrow's caps.
export type PillDensity = "regular" | "compact";

export function Pill({
  tone = "neutral",
  density = "regular",
  children,
}: {
  tone?: PillTone;
  density?: PillDensity;
  children: ReactNode;
}) {
  return (
    <span className={[s.pill, s[`pill_${tone}`], density === "compact" && s.pill_compact].filter(Boolean).join(" ")}>
      {children}
    </span>
  );
}
