import type { SVGProps } from "react";

// Icons drawn in the warm What's on frames (exported from Figma, colours
// switched to currentColor). Decorative: the control around each one carries
// the label.

type IconProps = SVGProps<SVGSVGElement>;

const icon = (size: number, p: IconProps) => ({
  width: size,
  height: size,
  viewBox: `0 0 ${size} ${size}`,
  fill: "none",
  "aria-hidden": true,
  focusable: false,
  ...p,
});

export const HeartIcon = (p: IconProps) => (
  <svg {...icon(20, p)}>
    <path
      d="M16.7482 5.77433L16.4904 5.44206C14.8503 3.32809 11.5581 3.68262 10.4056 6.09731C10.2428 6.4384 9.75728 6.4384 9.59449 6.09731C8.44202 3.68262 5.14981 3.32809 3.50966 5.44206L3.25186 5.77433C1.88083 7.54144 2.07879 10.0614 3.70893 11.5928L9.50278 17.0355C9.64793 17.1718 9.7205 17.24 9.79942 17.2746C9.9273 17.3306 10.0728 17.3306 10.2007 17.2746C10.2796 17.24 10.3522 17.1718 10.4973 17.0355L16.2911 11.5928C17.9213 10.0614 18.1193 7.54144 16.7482 5.77433Z"
      strokeWidth="2"
      stroke="currentColor"
    />
  </svg>
);

export const ExportIcon = (p: IconProps) => (
  <svg {...icon(20, p)}>
    <path d="M10 11.66V4.16M5.83 8.33 10 4.16l4.17 4.17" strokeWidth="2" stroke="currentColor" strokeLinecap="round" />
    <path
      d="M4.17 13.34v.83c0 .92.74 1.67 1.66 1.67h8.34c.92 0 1.66-.75 1.66-1.67v-.83"
      strokeWidth="2"
      stroke="currentColor"
    />
  </svg>
);

export const ArrowRightIcon = (p: IconProps) => (
  <svg {...icon(20, p)}>
    <path d="M5 10h10M11.67 6.66 15 10l-3.33 3.33" stroke="currentColor" />
  </svg>
);

export const ArrowLeftIcon = (p: IconProps) => (
  <svg {...icon(20, p)}>
    <path d="M15.83 10H3.33M8.33 5l-5 5 5 5" strokeWidth="2" stroke="currentColor" />
  </svg>
);

export const ChevronRightIcon = (p: IconProps) => (
  <svg {...icon(20, p)}>
    <path d="M8 15l5-5-5-5" strokeWidth="2" stroke="currentColor" />
  </svg>
);

export const ChevronLeftIcon = (p: IconProps) => (
  <svg {...icon(20, p)}>
    <path d="M12 5l-5 5 5 5" strokeWidth="2" stroke="currentColor" />
  </svg>
);

export const CalendarIcon = (p: IconProps) => (
  <svg {...icon(20, p)}>
    <g stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
      <path d="M14.17 2.5v3.33M5.83 2.5v3.33" />
      <path d="M17.5 9.17V9c0-1.89 0-2.83-.59-3.41C16.33 5 15.39 5 13.5 5h-7c-1.89 0-2.83 0-3.41.59C2.5 6.17 2.5 7.11 2.5 9v.17h15Z" />
      <path d="M6.5 17.5h7c1.89 0 2.83 0 3.41-.59.59-.58.59-1.52.59-3.41V9c0-1.89 0-2.83-.59-3.41C16.33 5 15.39 5 13.5 5h-7c-1.89 0-2.83 0-3.41.59C2.5 6.17 2.5 7.11 2.5 9v4.5c0 1.89 0 2.83.59 3.41.58.59 1.52.59 3.41.59Z" />
      <path d="M5 12.5h3.33M11.67 12.5H15M5 15h3.33M11.67 15H15" strokeOpacity=".25" />
    </g>
  </svg>
);

export const InfoIcon = (p: IconProps) => (
  <svg {...icon(16, p)}>
    <circle cx="8" cy="8" r="6" stroke="currentColor" />
    <circle cx="8" cy="5" r=".33" fill="currentColor" stroke="currentColor" />
    <path d="M8 11.33V6.66" stroke="currentColor" />
  </svg>
);

// The empty picture box on cards without a photo (113×106 in Figma).
export const PictureIcon = (p: IconProps) => (
  <svg width={113} height={106} viewBox="0 0 113 106" fill="none" aria-hidden focusable={false} {...p}>
    <path
      d="M18.07 92.75h76.43c2.2 0 4-1.79 4-4v-71.5c0-2.21-1.8-4-4-4H18.07c-2.21 0-4 1.79-4 4v71.5c0 2.21 1.79 4 4 4Z"
      strokeWidth="2"
      stroke="currentColor"
    />
    <path
      d="m14.07 66.25 19.46-18.33c.88-.82 2.27-.69 2.98.27l18.56 25.24c.67.9 1.94 1.09 2.83.4l22.83-17.59c.78-.6 1.88-.54 2.59.13l15.18 14.29"
      strokeWidth="2"
      stroke="currentColor"
    />
    <ellipse cx="75.04" cy="35.33" rx="9.38" ry="8.83" fill="currentColor" />
  </svg>
);

export const SearchIcon = (p: IconProps) => (
  <svg {...icon(20, p)}>
    <circle cx="9" cy="9" r="6" strokeWidth="1.8" stroke="currentColor" />
    <path d="M14 14l4 4" strokeWidth="1.8" strokeLinecap="round" stroke="currentColor" />
  </svg>
);

export const ExternalIcon = (p: IconProps) => (
  <svg {...icon(24, p)}>
    <path d="M20.5 9V3.5H15M20.5 3.5l-8 8" stroke="currentColor" />
    <path
      d="M11.5 5.5h-4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-4"
      strokeLinecap="round"
      stroke="currentColor"
    />
  </svg>
);

export const FlagIcon = (p: IconProps) => (
  <svg {...icon(18, p)}>
    <path
      d="M4.5 11.25v-7c0-.24 0-.35.07-.43.08-.07.2-.07.43-.07h7.29c.51 0 .77 0 .84.15.06.16-.12.34-.48.7L10.03 7.22c-.13.13-.2.2-.2.28s.07.15.2.28l2.62 2.62c.36.36.54.54.48.7-.07.15-.33.15-.84.15H4.5Zm0 0v3"
      strokeWidth="2"
      strokeLinecap="round"
      stroke="currentColor"
    />
  </svg>
);

export const PinIcon = (p: IconProps) => (
  <svg {...icon(18, p)}>
    <path
      d="M9 1.5a5.25 5.25 0 0 1 5.25 5.25c0 3.66-3.63 5.9-4.85 6.55a.85.85 0 0 1-.8 0C7.38 12.65 3.75 10.41 3.75 6.75A5.25 5.25 0 0 1 9 1.5Zm0 3a2.25 2.25 0 1 0 0 4.5 2.25 2.25 0 0 0 0-4.5Z"
      fill="currentColor"
    />
    <path
      d="M13.55 12.38c.46.34.7.72.7 1.12 0 .4-.24.78-.7 1.13-.46.34-1.13.62-1.93.82-.8.2-1.7.3-2.62.3s-1.83-.1-2.62-.3c-.8-.2-1.47-.48-1.93-.82-.46-.35-.7-.73-.7-1.13 0-.4.24-.78.7-1.12"
      strokeWidth="2"
      strokeLinecap="round"
      stroke="currentColor"
    />
  </svg>
);

export const ShareIcon = (p: IconProps) => (
  <svg {...icon(18, p)}>
    <path
      d="M3 9v6a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 15 15V9M6 4.5l3-3 3 3M9 1.5v9.75"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
    />
  </svg>
);

export const BookmarkIcon = (p: IconProps) => (
  <svg {...icon(18, p)}>
    <path
      d="m10.85 13.24.51.4c1.58 1.24 2.37 1.87 3.01 1.56.63-.31.63-1.31.63-3.33V6.75c0-2.12 0-3.18-.66-3.84-.66-.66-1.72-.66-3.84-.66h-3c-2.12 0-3.18 0-3.84.66C3 3.57 3 4.63 3 6.75v5.12c0 2.02 0 3.02.63 3.33.64.31 1.43-.32 3.01-1.56l.51-.4c.89-.7 1.33-1.05 1.85-1.05.52 0 .96.35 1.85 1.05Z"
      strokeWidth="2"
      stroke="currentColor"
    />
  </svg>
);
