"use client";

import type { ReactNode } from "react";
import { useOpenOnClick } from "./useOpenOnClick";

// A table row that opens `href` when clicked anywhere that isn't a control of
// its own. The row must also contain a real link to `href` for keyboard and
// screen-reader users; this only widens the mouse target.
export function ClickableRow({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const open = useOpenOnClick(href);

  return (
    <tr className={className} {...open}>
      {children}
    </tr>
  );
}
