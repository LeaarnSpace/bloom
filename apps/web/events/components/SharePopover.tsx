"use client";

import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import s from "./share.module.css";

// A button that opens Bloom's share panel: a sheet from the bottom on
// phones, a menu by the button on wider screens. A popover, so the browser
// handles closing it (Esc, a tap outside, the button again). Its contents are
// only drawn while it's open: a page has one of these on every card.
export function SharePopover({
  label,
  className,
  panel: draw,
  children,
}: {
  /** "Share Little Splash Saturdays", read out for the button and the panel. */
  label: string;
  className?: string;
  /** The panel's contents (a ShareSheet). */
  panel: (close: () => void) => ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<CSSProperties>();
  return (
    <>
      <button
        ref={button}
        type="button"
        popoverTarget={id}
        className={className}
        aria-label={label}
        aria-haspopup="dialog"
        title="Share"
      >
        {children}
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={label}
        className={s.panel}
        style={place}
        onBeforeToggle={(e) => {
          if (e.newState !== "open") return;
          if (button.current) setPlace(besideButton(button.current));
          setOpen(true);
        }}
        onToggle={(e) => {
          if (e.newState === "closed") setOpen(false);
        }}
      >
        {open && draw(() => panel.current?.hidePopover())}
      </div>
    </>
  );
}

// The panel's size on wide screens (share.module.css), to keep it on screen.
const WIDTH = 352;
const HEIGHT = 460;
const GAP = 8;
const EDGE = 16;

/**
 * Under the button, or over it when it only fits there (if it fits neither, the
 * page scrolls to the rest). Lined up with the button's outer edge. Page
 * coordinates, so it scrolls with the button.
 */
function besideButton(button: HTMLElement): CSSProperties {
  const { top, bottom, left: start, right } = button.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const wanted = start < clientWidth / 2 ? start : right - WIDTH;
  const left = Math.max(EDGE, Math.min(wanted, clientWidth - WIDTH - EDGE)) + window.scrollX;
  const under = clientHeight - bottom >= HEIGHT || top < HEIGHT;
  return {
    "--share-left": `${left}px`,
    "--share-top": under ? `${bottom + window.scrollY + GAP}px` : "auto",
    "--share-bottom": under ? "auto" : `${clientHeight - top - window.scrollY + GAP}px`,
  } as CSSProperties;
}
