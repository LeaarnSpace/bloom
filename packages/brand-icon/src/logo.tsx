import type { CSSProperties } from "react";
import { BLOOM_ICON_SRC } from "./icon-svg";

// The Bloom logo (Figma "Bloom-Gradient-Logo-Black-Wordmark-Transparent-BG",
// 2842:39825): the gradient icon, then "Bloom" in Manrope Bold. Figma draws it
// 125x47 in desktop headers and 96x36 on phones; set the height with
// --bloom-logo-height (default 47px) and everything scales from it.
// The word is live text so it can be dark (light backgrounds) or white.

export type LogoTone = "dark" | "light";

const INK: Record<LogoTone, string> = { dark: "#000", light: "#fff" };

export function BloomLogo({
  tone = "dark",
  className,
  style,
}: {
  tone?: LogoTone;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        height: "var(--bloom-logo-height, 47px)",
        color: INK[tone],
        ...style,
      }}
    >
      {/* The icon square is as tall as the logo; the word sits right after it. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- an inline SVG data URL, nothing to optimise */}
      <img src={BLOOM_ICON_SRC} alt="" width={100} height={100} style={{ height: "100%", width: "auto" }} />
      <span
        style={{
          fontFamily: "var(--font-manrope), system-ui, sans-serif",
          fontWeight: 700,
          // 50px on the 100px Figma component: half the logo's height.
          fontSize: "calc(var(--bloom-logo-height, 47px) / 2)",
          letterSpacing: "-0.02em",
          lineHeight: 1,
          whiteSpace: "nowrap",
        }}
      >
        Bloom
      </span>
    </span>
  );
}
