"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";
import s from "./ClickableCard.module.css";

// Controls inside the card keep their own clicks.
const INTERACTIVE = "a, button, input, select, textarea, label, summary, details, [tabindex], [role='tab']";

// A card that opens `href` when clicked anywhere that isn't a control of its
// own (links, tabs, a chart). Keyboard and screen-reader users get the real
// link the card must also contain (usually in its header); this only widens
// the mouse target. Ctrl/⌘-click opens a new tab, and selecting text doesn't
// navigate.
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
  const router = useRouter();

  function open(e: MouseEvent<HTMLElement>) {
    if (e.defaultPrevented || e.button !== 0) return;
    if ((e.target as Element).closest(INTERACTIVE)) return;
    if (window.getSelection()?.toString()) return;
    if (e.metaKey || e.ctrlKey) window.open(href, "_blank", "noopener");
    else router.push(href);
  }

  return (
    <section
      className={[s.card, className].filter(Boolean).join(" ")}
      aria-labelledby={labelledBy}
      onClick={open}
      onMouseEnter={() => router.prefetch(href)}
    >
      {children}
    </section>
  );
}
