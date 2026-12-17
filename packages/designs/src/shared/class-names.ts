// The home page's browser-only pieces (menu, morphing text, tilting cards) join
// class names with this instead of @bloom/core's `cx`. Sharing core's module
// with What's on made the build bundle these pieces into a file every events
// page downloads (+14 KB gzipped), so they keep their own one-liner.
export const cx = (...classes: (string | false | null | undefined)[]): string => classes.filter(Boolean).join(" ");
