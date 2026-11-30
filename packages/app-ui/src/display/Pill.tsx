import type { ReactNode } from "react";
import s from "./Display.module.css";

// Figma "Pill": 11px semibold on a tinted capsule (status chips, plan badges).
export type PillTone = "success" | "warning" | "info" | "pro" | "danger" | "neutral" | "selected" | "outline";

export function Pill({ tone = "neutral", children }: { tone?: PillTone; children: ReactNode }) {
  return <span className={`${s.pill} ${s[`pill_${tone}`]}`}>{children}</span>;
}
