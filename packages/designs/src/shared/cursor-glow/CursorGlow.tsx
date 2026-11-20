"use client";

import { useEffect, useRef } from "react";
import { HOVER_GROUP_ATTR } from "../hover-group";
import s from "./cursor-glow.module.css";

// A soft light that follows the mouse across its parent while its hover group
// (see hover-group.ts) is hovered. Glow from the "Sleepy Kitty Cards" reference
// (user request, 2026-11-19).
//
// Place it as a child of the element to light up; that element needs
// position: relative and isolation: isolate, so the glow sits above its
// background and below its content. Tune it with --glow-color (an "r g b"
// triplet) and --glow-strength (peak opacity).
export function CursorGlow() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const glow = ref.current;
    const surface = glow?.parentElement;
    // Listen on the hover group, which stays still, but measure against the
    // surface being lit (which may be tilted).
    const host = surface?.closest(`[${HOVER_GROUP_ATTR}]`) ?? surface;
    if (!glow || !surface || !(host instanceof HTMLElement)) return;

    let frame = 0;
    let x = 0;
    let y = 0;
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = surface.getBoundingClientRect();
      x = event.clientX - box.left;
      y = event.clientY - box.top;
      // At most one style write per frame.
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        glow.style.setProperty("--glow-x", `${x}px`);
        glow.style.setProperty("--glow-y", `${y}px`);
      });
    };

    host.addEventListener("pointerenter", move);
    host.addEventListener("pointermove", move);
    return () => {
      host.removeEventListener("pointerenter", move);
      host.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <span ref={ref} className={s.glow} aria-hidden="true" />;
}
