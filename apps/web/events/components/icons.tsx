import type { SVGProps } from "react";

// Icons drawn in the What's on designs (exported from Figma). They take the
// text colour, so each design colours them with CSS.

type IconProps = SVGProps<SVGSVGElement>;
const base = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

// The ⓘ before "Sponsored ad" (same drawing as warm's).
export const InfoIcon = (p: IconProps) => (
  <svg width="16" height="16" viewBox="0 0 16 16" strokeWidth="1" {...base} {...p}>
    <circle cx="8" cy="8" r="6" />
    <circle cx="8" cy="5" r=".33" fill="currentColor" />
    <path d="M8 11.33V6.66" />
  </svg>
);

// WhatsApp's speech bubble with a handset, in the icons' line style. Coloured
// by the design (clean: WhatsApp green on the round-up card).
export const WhatsAppIcon = (p: IconProps) => (
  <svg width="24" height="24" viewBox="0 0 24 24" strokeWidth="1.5" {...base} {...p}>
    <path d="M3.5 20.5 4.8 16.3A8.5 8.5 0 1 1 7.9 19.3L3.5 20.5Z" />
    <path d="M9.2 8.4c.2-.3.5-.4.8-.3l.9 1.9-.7.9c.5 1.1 1.4 2 2.5 2.5l.9-.7 1.9.9c.1.3 0 .6-.3.8-.6.5-1.4.7-2.2.4a7 7 0 0 1-4.3-4.3c-.2-.8 0-1.6.5-2.1Z" />
  </svg>
);

export const ShareIcon = (p: IconProps) => (
  <svg width="18" height="18" viewBox="0 0 18 18" strokeWidth="2" {...base} {...p}>
    <path d="M3 9v5.25a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5V9M12 4.5l-3-3-3 3M9 1.5v9.75" />
  </svg>
);

export const BookmarkIcon = (p: IconProps) => (
  <svg width="18" height="18" viewBox="0 0 18 18" strokeWidth="2" {...base} {...p}>
    <path d="M14.25 15.75 9 12l-5.25 3.75v-12a1.5 1.5 0 0 1 1.5-1.5h7.5a1.5 1.5 0 0 1 1.5 1.5v12Z" />
  </svg>
);

export const SearchIcon = (p: IconProps) => (
  <svg width="18" height="18" viewBox="0 0 18 18" strokeWidth="1.5" {...base} {...p}>
    <circle cx="8.25" cy="8.25" r="6" />
    <path d="m15.75 15.75-3.22-3.22" />
  </svg>
);

export const ChevronIcon = ({ direction = "left", ...p }: IconProps & { direction?: "left" | "right" }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" strokeWidth="1.8" {...base} {...p}>
    <path d={direction === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
  </svg>
);

export const ImagePlaceholderIcon = (p: IconProps) => (
  <svg width="40" height="40" viewBox="0 0 40 40" strokeWidth="2.5" {...base} {...p}>
    <rect x="5" y="5" width="30" height="30" rx="5" />
    <circle cx="15" cy="15" r="2.67" />
    <path d="M35 25.83 26.67 17.5 8.34 35" />
  </svg>
);

/** Circle with a plus (closed) or minus (open), as on the filter groups. */
export const ToggleIcon = (p: IconProps) => (
  <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden {...p}>
    <circle cx="14" cy="14" r="14" fill="var(--toggle-bg, #e3edf7)" />
    <path d="M10.15 14h7.7" stroke="var(--toggle-ink, #305dab)" strokeWidth="1.4" strokeLinecap="round" />
    <path data-plus d="M14 10.15v7.7" stroke="var(--toggle-ink, #305dab)" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const CloseIcon = (p: IconProps) => (
  <svg width="12" height="12" viewBox="0 0 12 12" strokeWidth="1.5" {...base} {...p}>
    <path d="m3 3 6 6M9 3 3 9" />
  </svg>
);

const factBase = { ...base, width: 20, height: 20, viewBox: "0 0 20 20", strokeWidth: 1.46 } as const;

export const CalendarIcon = (p: IconProps) => (
  <svg {...factBase} {...p}>
    <path d="M6.66 1.67V5M13.34 1.67V5M4.17 3.33h11.66c.92 0 1.67.75 1.67 1.67v11.67c0 .92-.75 1.66-1.67 1.66H4.17c-.92 0-1.67-.74-1.67-1.66V5c0-.92.75-1.67 1.67-1.67ZM2.5 8.33h15" />
  </svg>
);

export const ExternalIcon = (p: IconProps) => (
  <svg {...factBase} {...p}>
    <path d="M17 7.5V3h-4.5M17 3l-6.67 6.67M9.5 4.5H6.17c-.93 0-1.67.74-1.67 1.66v7.67c0 .92.74 1.67 1.67 1.67h7.66c.92 0 1.67-.75 1.67-1.67V10.5" />
  </svg>
);

export const PinIcon = (p: IconProps) => (
  <svg {...factBase} {...p}>
    <path d="M16.67 8.33c0 5-6.67 10-6.67 10s-6.66-5-6.66-10a6.67 6.67 0 0 1 13.33 0Z" />
    <circle cx="10" cy="8.33" r="2.5" />
  </svg>
);

export const PeopleIcon = (p: IconProps) => (
  <svg {...factBase} {...p}>
    <path d="M13.33 17.5v-1.67a3.33 3.33 0 0 0-3.33-3.33H5a3.33 3.33 0 0 0-3.34 3.33v1.67" />
    <circle cx="7.5" cy="5.83" r="3.33" />
    <path d="M18.34 17.5v-1.67a3.33 3.33 0 0 0-2.5-3.22M13.34 2.61a3.33 3.33 0 0 1 0 6.46" />
  </svg>
);

export const TagIcon = (p: IconProps) => (
  <svg {...factBase} {...p}>
    <path d="M10.49 2.15a1.67 1.67 0 0 0-1.18-.48H3.33a1.67 1.67 0 0 0-1.67 1.66v5.98c0 .44.18.87.49 1.18l7.25 7.25a2 2 0 0 0 2.85 0l5.48-5.48a2 2 0 0 0 0-2.85l-7.24-7.26Z" />
    <circle cx="6.25" cy="6.25" r="0.42" fill="currentColor" />
  </svg>
);

// The phone header and its search and menu panels (Figma 1948:33420, 1948:33462).
const panelBase = { ...base, width: 18, height: 18, viewBox: "0 0 18 18", strokeWidth: 1.5 } as const;

export const MenuIcon = (p: IconProps) => (
  <svg {...panelBase} {...p}>
    <path d="M3 4.5h12M3 9h12M3 13.5h12" />
  </svg>
);

export const BackIcon = (p: IconProps) => (
  <svg {...panelBase} {...p}>
    <path d="M14.25 9H3.75M8.25 4.5 3.75 9l4.5 4.5" />
  </svg>
);

export const ClockIcon = (p: IconProps) => (
  <svg {...panelBase} {...p}>
    <circle cx="9" cy="9" r="6.75" />
    <path d="M9 5.25V9l2.25 1.5" />
  </svg>
);

export const ArrowUpRightIcon = (p: IconProps) => (
  <svg {...panelBase} {...p}>
    <path d="M5.25 12.75 12.75 5.25M6 5.25h6.75V12" />
  </svg>
);

export const NextIcon = (p: IconProps) => (
  <svg {...panelBase} {...p}>
    <path d="m6.75 4.5 4.5 4.5-4.5 4.5" />
  </svg>
);

/** ✓ before a chosen chip ("✓ This week"). */
export const CheckIcon = (p: IconProps) => (
  <svg width="16" height="16" viewBox="0 0 16 16" strokeWidth="1.6" {...base} {...p}>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
