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

// The event page's facts, as drawn ("Calendar_light", "Pin_alt_light", "Group_light", "Lable_light").
const line = { stroke: "currentColor", strokeLinecap: "round" } as const;

export const FactCalendarIcon = (p: IconProps) => (
  <svg {...icon(24, p)}>
    <g {...line}>
      <path d="M7 21H17C18.8856 21 19.8284 21 20.4142 20.4142C21 19.8284 21 18.8856 21 17V10C21 8.11438 21 7.17157 20.4142 6.58579C19.8284 6 18.8856 6 17 6H7C5.11438 6 4.17157 6 3.58579 6.58579C3 7.17157 3 8.11438 3 10V17C3 18.8856 3 19.8284 3.58579 20.4142C4.17157 21 5.11438 21 7 21Z" />
      <path d="M3 11L21 11" />
      <path d="M9 16H15" />
      <path d="M8 3L8 7" />
      <path d="M16 3L16 7" />
    </g>
  </svg>
);

export const FactPinIcon = (p: IconProps) => (
  <svg {...icon(24, p)}>
    <g {...line}>
      <path d="M19.3612 17C20.1072 17.4561 20.5 17.9734 20.5 18.5C20.5 19.0266 20.1072 19.5439 19.3612 20C18.6152 20.4561 17.5422 20.8348 16.25 21.0981C14.9578 21.3614 13.4921 21.5 12 21.5C10.5079 21.5 9.04216 21.3614 7.75 21.0981C6.45784 20.8348 5.38482 20.4561 4.63878 20C3.89275 19.5439 3.5 19.0266 3.5 18.5C3.5 17.9734 3.89275 17.4561 4.63878 17" />
      <path d="M19.5 10C19.5 15.018 14.0117 18.4027 12.4249 19.2764C12.1568 19.424 11.8432 19.424 11.5751 19.2764C9.98831 18.4027 4.5 15.018 4.5 10C4.5 5.5 8.13401 2.5 12 2.5C16 2.5 19.5 5.5 19.5 10Z" />
      <circle cx="12" cy="10" r="3.5" />
    </g>
  </svg>
);

export const FactPeopleIcon = (p: IconProps) => (
  <svg {...icon(24, p)}>
    <g {...line}>
      <circle cx="12" cy="8" r="2.5" />
      <path d="M13.7679 6.5C13.9657 6.15743 14.2607 5.88121 14.6154 5.70625C14.9702 5.5313 15.3689 5.46548 15.7611 5.51711C16.1532 5.56874 16.5213 5.73551 16.8187 5.99632C17.1161 6.25713 17.3295 6.60028 17.4319 6.98236C17.5342 7.36445 17.521 7.76831 17.3939 8.14288C17.2667 8.51745 17.0313 8.8459 16.7175 9.08671C16.4037 9.32751 16.0255 9.46985 15.6308 9.49572C15.2361 9.52159 14.8426 9.42983 14.5 9.23205" />
      <path d="M10.2321 6.5C10.0343 6.15743 9.73935 5.88121 9.38458 5.70625C9.02981 5.5313 8.63113 5.46548 8.23895 5.51711C7.84677 5.56874 7.47871 5.73551 7.18131 5.99632C6.88391 6.25713 6.67053 6.60028 6.56815 6.98236C6.46577 7.36445 6.47899 7.76831 6.60614 8.14288C6.73329 8.51745 6.96866 8.8459 7.28248 9.08671C7.5963 9.32751 7.97448 9.46985 8.36919 9.49572C8.76391 9.52159 9.15743 9.42983 9.5 9.23205" />
      <path d="M12 12.5C7.91976 12.5 6.86649 15.8022 6.59461 17.507C6.50763 18.0524 6.94771 18.5 7.5 18.5H16.5C17.0523 18.5 17.4924 18.0524 17.4054 17.507C17.1335 15.8022 16.0802 12.5 12 12.5Z" />
      <path d="M15.5002 11.5C17.9478 11.5001 18.9278 13.9456 19.2961 15.416C19.4398 15.9899 18.9863 16.5 18.3947 16.5H17.1799C16.7332 14.9564 15.6621 13.0139 13.0871 12.5859C13.6651 11.9528 14.4469 11.5 15.5002 11.5Z" />
      <path d="M8.49977 11.5C9.55278 11.5 10.3339 11.9531 10.9119 12.5859C8.33769 13.0142 7.26667 14.9566 6.82008 16.5H5.60524C5.01362 16.5 4.56015 15.9899 4.70387 15.416C5.07215 13.9456 6.05221 11.5002 8.49977 11.5Z" />
    </g>
  </svg>
);

export const FactPriceIcon = (p: IconProps) => (
  <svg {...icon(24, p)}>
    <g {...line}>
      <path d="M20.2604 10.8906L17.5937 6.8906C17.3031 6.45463 17.1578 6.23665 16.9367 6.11833C16.7156 6 16.4536 6 15.9296 6H5C4.05719 6 3.58579 6 3.29289 6.29289C3 6.58579 3 7.05719 3 8V16C3 16.9428 3 17.4142 3.29289 17.7071C3.58579 18 4.05719 18 5 18H15.9296C16.4536 18 16.7156 18 16.9367 17.8817C17.1578 17.7633 17.3031 17.5454 17.5937 17.1094L20.2604 13.1094C20.6189 12.5717 20.7981 12.3028 20.7981 12C20.7981 11.6972 20.6189 11.4283 20.2604 10.8906Z" />
      <circle cx="15" cy="12" r="1" fill="currentColor" />
    </g>
  </svg>
);

/** The tick on the chosen date chip ("Done"). */
export const TickIcon = (p: IconProps) => (
  <svg {...icon(16, p)}>
    <path d="M3.33 9.33 6 11.33 12 4" stroke="currentColor" strokeWidth="2" />
  </svg>
);

// "Filter" (2914:45017): three sliders.
export const FilterIcon = (p: IconProps) => (
  <svg {...icon(24, p)} width={p.width ?? 18} height={p.height ?? 18}>
    <g stroke="currentColor" strokeLinecap="round">
      <path d="M5 12V4M19 20v-3M5 20v-4M19 13V4M12 7V4M12 20v-9" />
      <circle cx="5" cy="14" r="2" />
      <circle cx="12" cy="9" r="2" />
      <circle cx="19" cy="15" r="2" />
    </g>
  </svg>
);

// "Sort" (281:4226): three shortening lines.
export const SortIcon = (p: IconProps) => (
  <svg {...icon(24, p)}>
    <path d="M5 7h14M5 12h10M5 17h6" stroke="currentColor" strokeLinecap="round" />
  </svg>
);

// "Close_round_light" on an active filter chip.
export const SmallCloseIcon = (p: IconProps) => (
  <svg {...icon(14, p)}>
    <path d="M10.5 3.5l-7 7M3.5 3.5l7 7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
