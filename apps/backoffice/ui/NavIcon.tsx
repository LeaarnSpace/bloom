import type { SVGProps } from "react";

// Line icons for the back-office navigation (24px grid, 1.75 stroke).
// Stroke follows currentColor so the nav sets the colour.
const PATHS = {
  home: ["M3 10.5 12 3l9 7.5", "M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"],
  providers: [
    "M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16",
    "M16 9h2a2 2 0 0 1 2 2v10",
    "M2 21h20",
    "M8 7h4",
    "M8 11h4",
    "M8 15h4",
  ],
  listings: ["M9 6h11", "M9 12h11", "M9 18h11", "M4 6h.01", "M4 12h.01", "M4 18h.01"],
  events: ["M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z", "M3 10h18", "M8 3v4", "M16 3v4"],
  plans: ["M12 3.5 14.6 8.8l5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z"],
  areas: ["M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11Z", "M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"],
  ads: ["M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1Z", "M16 8.5a5 5 0 0 1 0 7", "M19 5.5a9 9 0 0 1 0 13"],
  staff: [
    "M16 21v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V21",
    "M9 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
    "M22 21v-1.5a4 4 0 0 0-3-3.87",
    "M16 3.63a4 4 0 0 1 0 7.75",
  ],
  account: ["M20 21v-1.5a4.5 4.5 0 0 0-4.5-4.5h-7A4.5 4.5 0 0 0 4 19.5V21", "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"],
  signOut: ["M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3", "M10 17l-5-5 5-5", "M5 12h11"],
  arrow: ["M5 12h14", "M13 6l6 6-6 6"],
  alert: [
    "M12 9v4",
    "M12 17h.01",
    "M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z",
  ],
  check: ["M20 6 9 17l-5-5"],
  upload: ["M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3", "M12 15V4", "M7 9l5-5 5 5"],
} as const;

export type NavIconName = keyof typeof PATHS;

export function NavIcon({ name, size = 20, ...rest }: { name: NavIconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
      {...rest}
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
