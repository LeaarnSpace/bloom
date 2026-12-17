import { useRef, type TouchEvent } from "react";

const CLOSE_AT = 70;

/**
 * Touch handlers for the top of a bottom sheet (a popover): the sheet follows
 * the finger down, and closes when let go far enough, else slides back.
 */
export function useSwipeDown(close: () => void) {
  const from = useRef<number>(undefined);
  const sheet = (e: TouchEvent) => (e.currentTarget as HTMLElement).closest<HTMLElement>("[popover]");
  const moved = (e: TouchEvent) => Math.max(0, e.changedTouches[0]!.clientY - (from.current ?? Infinity));
  const reset = (e: TouchEvent) => {
    from.current = undefined;
    sheet(e)?.style.removeProperty("translate");
  };
  return {
    onTouchStart: (e: TouchEvent) => {
      from.current = e.touches.length === 1 ? e.touches[0]!.clientY : undefined;
    },
    onTouchMove: (e: TouchEvent) => {
      sheet(e)?.style.setProperty("translate", `0 ${moved(e)}px`);
    },
    onTouchEnd: (e: TouchEvent) => {
      if (moved(e) > CLOSE_AT) close();
      reset(e);
    },
    onTouchCancel: reset,
  };
}
