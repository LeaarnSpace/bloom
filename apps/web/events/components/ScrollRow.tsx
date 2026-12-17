"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronIcon } from "@/site/components/icons";

interface Classes {
  root?: string;
  track?: string;
  button?: string;
  fade?: string;
}

// A row that scrolls sideways, with previous/next buttons that page through it
// and a fade at the end while there is more to see.
export function ScrollRow({ classes, label, children }: { classes: Classes; label: string; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () =>
      setEdges({ start: el.scrollLeft <= 1, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 });
    update();
    // Keep the chosen day in view.
    el.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const page = (direction: 1 | -1) => {
    const el = track.current;
    el?.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className={classes.root}>
      <button
        type="button"
        className={classes.button}
        aria-label={`Earlier ${label}`}
        disabled={edges.start}
        onClick={() => page(-1)}
      >
        <ChevronIcon direction="left" />
      </button>
      <div ref={track} className={classes.track}>
        {children}
      </div>
      {!edges.end && <span className={classes.fade} aria-hidden />}
      <button
        type="button"
        className={classes.button}
        aria-label={`Later ${label}`}
        disabled={edges.end}
        onClick={() => page(1)}
      >
        <ChevronIcon direction="right" />
      </button>
    </div>
  );
}
