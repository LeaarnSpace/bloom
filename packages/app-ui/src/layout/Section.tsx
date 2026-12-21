import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cx } from "@bloom/core";
import s from "./Layout.module.css";

// Full-width page band with the 100px (desktop) / 16px (phone) gutters.
// Spacing presets follow the frames: "auth" 64/88, "page" 48/80, "intro"
// 48/32, "content" 40/72, "tight" 26 (steppers).
export type SectionSpacing = "auth" | "page" | "intro" | "content" | "tight";

export function Section({
  tone = "plain",
  spacing = "page",
  bordered,
  className,
  children,
  ...rest
}: {
  tone?: "plain" | "subtle";
  spacing?: SectionSpacing;
  bordered?: boolean;
  className?: string;
  children: ReactNode;
} & HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cx(s.section, s[`tone_${tone}`], s[`space_${spacing}`], bordered && s.bordered, className)}
      {...rest}
    >
      <div className={s.sectionInner}>{children}</div>
    </section>
  );
}

// Main content beside a 397px guidance column (onboarding, listing steps).
export function SplitLayout({ main, side, sideOffset = 0 }: { main: ReactNode; side: ReactNode; sideOffset?: number }) {
  return (
    <div className={s.split} style={{ "--side-offset": `${sideOffset / 16}rem` } as CSSProperties}>
      <div className={s.splitMain}>{main}</div>
      <div className={s.splitSide}>{side}</div>
    </div>
  );
}

// `stack`: on phones the buttons fill the width, one per row (Figma mobile
// onboarding, 3286:115).
export function ButtonRow({ children, stack }: { children: ReactNode; stack?: boolean }) {
  return <div className={stack ? `${s.buttonRow} ${s.buttonRowStack}` : s.buttonRow}>{children}</div>;
}
