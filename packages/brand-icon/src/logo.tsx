/// <reference types="next/image-types/global" />
import type { CSSProperties } from "react";
import { BLOOM_ICON_SVG, croppedIconSvg, iconSrc, solidIconSvg } from "./icon-svg";
// BLOOM_ICON_SVG as a file: Next serves it at a hashed address, cached for a
// year, instead of a 9 KB data URL in every page (twice: header and phone menu).
import bloomIcon from "./bloom-icon.svg";

// The Bloom logo (Figma "Bloom-Gradient-Logo-Black-Wordmark-Transparent-BG",
// 2842:39825): the gradient icon, then "Bloom" in Manrope Bold. Figma draws it
// 125x47 in desktop headers and 96x36 on phones; set the height with
// --bloom-logo-height (default 47px) and everything scales from it.
// The word is live text so it can be dark (light backgrounds) or white.
//
// `colour` gives the one-colour version instead (the back office's red,
// logos/Bloom-Back-Office-*): the icon in that colour, and the word too unless
// `tone` says otherwise (white word on a dark panel).

export type LogoTone = "dark" | "light";

const INK: Record<LogoTone, string> = { dark: "#000", light: "#fff" };

export function BloomLogo({
  tone,
  colour,
  className,
  style,
}: {
  tone?: LogoTone;
  colour?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const ink = tone ? INK[tone] : (colour ?? INK.dark);
  return (
    <span
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        height: "var(--bloom-logo-height, 47px)",
        color: ink,
        ...style,
      }}
    >
      {/* The icon square is as tall as the logo; the word sits right after it. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- an SVG, nothing to optimise */}
      <img
        src={colour ? iconSrc(solidIconSvg(colour)) : bloomIcon.src}
        alt=""
        width={100}
        height={100}
        style={{ height: "100%", width: "auto" }}
      />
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

/**
 * The icon on its own, cropped to the artwork (no margin), so its height is
 * the artwork's height: size it with CSS height and the width follows.
 * `colour` gives the one-colour version.
 */
export function BloomIcon({ colour, className }: { colour?: string; className?: string }) {
  const svg = croppedIconSvg(colour ? solidIconSvg(colour) : BLOOM_ICON_SVG);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- an inline SVG data URL, nothing to optimise
    <img src={iconSrc(svg)} alt="" width={62.7815} height={54.1722} className={className} style={{ width: "auto" }} />
  );
}
