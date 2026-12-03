"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

// Controls inside the clickable area keep their own clicks.
const INTERACTIVE = "a, button, input, select, textarea, label, summary, details, [tabindex], [role='tab']";

// Handlers that open `href` when an element (a card, a table row) is clicked
// anywhere that isn't a control of its own. This only widens the mouse target:
// keyboard and screen-reader users need a real link to `href` inside the
// element too. Ctrl/⌘-click or middle-click opens a new tab, selecting text
// doesn't navigate, and hovering prefetches the page.
export function useOpenOnClick(href: string) {
  const router = useRouter();

  function shouldOpen(e: MouseEvent<HTMLElement>) {
    if (e.defaultPrevented) return false;
    if ((e.target as Element).closest(INTERACTIVE)) return false;
    return !window.getSelection()?.toString();
  }

  return {
    onClick(e: MouseEvent<HTMLElement>) {
      if (e.button !== 0 || !shouldOpen(e)) return;
      if (e.metaKey || e.ctrlKey) window.open(href, "_blank", "noopener");
      else router.push(href);
    },
    onAuxClick(e: MouseEvent<HTMLElement>) {
      if (e.button !== 1 || !shouldOpen(e)) return;
      window.open(href, "_blank", "noopener");
    },
    onMouseEnter() {
      router.prefetch(href);
    },
  };
}
