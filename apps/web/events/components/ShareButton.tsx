"use client";

import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { LocalDate } from "@bloom/core";
import type { CardEvent } from "@/events/lib/card-event";
import { SharePanel } from "./SharePanel";
import s from "./share.module.css";

// Opens Bloom's share panel for an event on one day: a sheet from the bottom on
// phones, a menu by the button on wider screens. A popover, so the browser
// handles closing it (Esc, a tap outside, the button again). Its contents are
// only drawn while it's open: a page has one of these on every card.
export function ShareButton({
  event,
  date,
  className,
  children,
}: {
  event: CardEvent;
  date: LocalDate;
  className?: string;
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
        aria-label={`Share ${event.title}`}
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
        aria-label={`Share ${event.title}`}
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
        {open && <SharePanel event={event} date={date} close={() => panel.current?.hidePopover()} />}
      </div>
    </>
  );
}

// The panel's size on wide screens (share.module.css), to keep it on screen.
const WIDTH = 352;
const HEIGHT = 450;
const GAP = 8;
const EDGE = 16;

/** Under the button, or over it when there's more room there. Page coordinates, so it scrolls with the button. */
function besideButton(button: HTMLElement): CSSProperties {
  const { top, bottom, right } = button.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const left = Math.max(EDGE, Math.min(right - WIDTH, clientWidth - WIDTH - EDGE)) + window.scrollX;
  const under = clientHeight - bottom >= HEIGHT || clientHeight - bottom >= top;
  return {
    "--share-left": `${left}px`,
    "--share-top": under ? `${bottom + window.scrollY + GAP}px` : "auto",
    "--share-bottom": under ? "auto" : `${clientHeight - top - window.scrollY + GAP}px`,
  } as CSSProperties;
}
