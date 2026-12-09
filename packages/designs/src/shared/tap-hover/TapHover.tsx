"use client";

import { useEffect } from "react";
import { HOVER_GROUP_ATTR, TAPPED_ATTR } from "../hover-group";

// Phones can't hover, so a tap plays a card's hover animation instead: the
// tapped card gets TAPPED_ATTR, which the cards' CSS treats like :hover.
// Tapping it again, or anywhere else, puts it back. A mouse is left to :hover.
// Listens on the document, so one per page covers every card.
export function TapHover() {
  useEffect(() => {
    let touch = false;
    const down = (event: PointerEvent) => {
      touch = event.pointerType !== "mouse";
    };
    // A click, not pointerup, so scrolling past a card doesn't set it off.
    const click = (event: MouseEvent) => {
      if (!touch) return;
      const card = event.target instanceof Element ? event.target.closest(`[${HOVER_GROUP_ATTR}]`) : null;
      for (const other of document.querySelectorAll(`[${TAPPED_ATTR}]`)) {
        if (other !== card) other.removeAttribute(TAPPED_ATTR);
      }
      card?.toggleAttribute(TAPPED_ATTR);
    };
    document.addEventListener("pointerdown", down, { passive: true });
    document.addEventListener("click", click);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("click", click);
    };
  }, []);
  return null;
}
