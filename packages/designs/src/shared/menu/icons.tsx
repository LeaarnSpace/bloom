import type { SVGProps } from "react";

// The phone menu's icons (Figma 1948:33420). They take the text colour.
type IconProps = SVGProps<SVGSVGElement>;
const base = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;
const panel = { ...base, width: 18, height: 18, viewBox: "0 0 18 18", strokeWidth: 1.5 } as const;

export const MenuIcon = (p: IconProps) => (
  <svg {...panel} {...p}>
    <path d="M3 4.5h12M3 9h12M3 13.5h12" />
  </svg>
);

export const NextIcon = (p: IconProps) => (
  <svg {...panel} {...p}>
    <path d="m6.75 4.5 4.5 4.5-4.5 4.5" />
  </svg>
);

export const CloseIcon = (p: IconProps) => (
  <svg width="12" height="12" viewBox="0 0 12 12" strokeWidth="1.5" {...base} {...p}>
    <path d="m3 3 6 6M9 3 3 9" />
  </svg>
);
