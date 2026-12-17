"use client";

import { cx } from "@bloom/core";
import type { ReactNode } from "react";
import s from "./ClickableCard.module.css";
import { useOpenOnClick } from "./useOpenOnClick";

// A card that opens `href` when clicked anywhere that isn't a control of its
// own (links, tabs, a chart). Keyboard and screen-reader users get the real
// link the card must also contain (usually in its header); this only widens
// the mouse target.
export function ClickableCard({
  href,
  children,
  className,
  "aria-labelledby": labelledBy,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  "aria-labelledby"?: string;
}) {
  const open = useOpenOnClick(href);

  return (
    <section className={cx(s.card, className)} aria-labelledby={labelledBy} {...open}>
      {children}
    </section>
  );
}
