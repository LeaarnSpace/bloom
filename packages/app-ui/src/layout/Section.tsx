import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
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
      className={[s.section, s[`tone_${tone}`], s[`space_${spacing}`], bordered && s.bordered, className]
        .filter(Boolean)
        .join(" ")}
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

export function Stack({ gap = 24, children, className }: { gap?: number; children: ReactNode; className?: string }) {
  return (
    <div className={[s.stack, className].filter(Boolean).join(" ")} style={{ gap: `${gap / 16}rem` }}>
      {children}
    </div>
  );
}

export function ButtonRow({ children }: { children: ReactNode }) {
  return <div className={s.buttonRow}>{children}</div>;
}
