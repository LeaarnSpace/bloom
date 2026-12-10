"use client";

import { useEffect, useRef, useState } from "react";

// A card drawing served as a cached static SVG file, so it isn't repeated in
// every page's HTML. It shows as a lazy <img>; once that has loaded, the same
// file (now in the browser cache) is put inline so CSS can move its parts on
// hover. The box keeps the drawing's size throughout, so nothing shifts.
export function LiveArt({
  src,
  width,
  height,
  className,
}: {
  src: string;
  width: number;
  height: number;
  className?: string;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [markup, setMarkup] = useState<string>();

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    let live = true;
    const inline = () =>
      fetch(src)
        .then((response) => (response.ok ? response.text() : undefined))
        .then((text) => {
          if (live && text?.startsWith("<svg")) setMarkup(text);
        })
        // The <img> stays if the fetch fails: the drawing just doesn't move.
        .catch(() => {});
    if (img.complete && img.naturalWidth) inline();
    else img.addEventListener("load", inline, { once: true });
    return () => {
      live = false;
      img.removeEventListener("load", inline);
    };
  }, [src]);

  if (markup) return <span className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: markup }} />;
  return (
    <span className={className} aria-hidden="true">
      <img ref={imgRef} src={src} width={width} height={height} alt="" loading="lazy" decoding="async" />
    </span>
  );
}
