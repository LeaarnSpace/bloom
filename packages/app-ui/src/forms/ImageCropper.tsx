"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { Button } from "../actions/Button";
import { Spinner } from "../feedback/Spinner";
import { cropRect, fitView, MAX_ZOOM, panView, placement, zoomView, type CropView, type ImageSize } from "./crop";
import { cropToFile } from "./crop-file";
import s from "./ImageCropper.module.css";

export interface ImageCropperProps {
  /** The picture to crop. */
  file: File;
  /** Frame shape, width ÷ height (1 for a square). */
  aspect: number;
  /** Widest the result is made, in pixels. */
  maxWidth: number;
  title?: string;
  /** Accepted types for "Choose another". */
  accept?: string;
  /** Fill see-through parts with white (covers); logos keep them. */
  opaque?: boolean;
  /** `original` is the picture the crop was made from. */
  onDone: (cropped: File, original: File) => void;
  onCancel: () => void;
}

type Loaded = { url: string; img: HTMLImageElement; size: ImageSize };

const NUDGE = 10;
const ZOOM_STEP = 1.15;

// A modal crop dialog: the picture under a fixed-shape frame. Drag (mouse or
// finger) to move it; zoom with the slider, a pinch or the mouse wheel. On a
// keyboard the frame takes arrow keys to move and + / − to zoom.
export function ImageCropper({
  file,
  aspect,
  maxWidth,
  title = "Crop your picture",
  accept = "image/*",
  opaque = false,
  onDone,
  onCancel,
}: ImageCropperProps) {
  const ids = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const another = useRef<HTMLInputElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const [source, setSource] = useState(file);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<CropView>({ zoom: 1, cx: 0, cy: 0 });
  const [frameWidth, setFrameWidth] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);

  // Opens the picture; the browser turns it upright from its camera details.
  useEffect(() => {
    const url = URL.createObjectURL(source);
    const img = new Image();
    let live = true;
    setLoaded(null);
    setFailed(false);
    img.onload = () => {
      if (!live) return;
      const size = { width: img.naturalWidth, height: img.naturalHeight };
      setLoaded({ url, img, size });
      setView(fitView(size));
    };
    img.onerror = () => live && setFailed(true);
    img.src = url;
    return () => {
      live = false;
      URL.revokeObjectURL(url);
    };
  }, [source]);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setFrameWidth(entry?.contentRect.width ?? 0));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Wheel zoom needs a non-passive listener to keep the page from scrolling.
  const size = loaded?.size;
  useEffect(() => {
    const el = frame.current;
    if (!el || !size) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const factor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015));
      const anchor = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
      setView((v) => zoomView(size, aspect, v, v.zoom * factor, anchor));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [size, aspect]);

  const zoomTo = (zoom: number) => size && setView((v) => zoomView(size, aspect, v, zoom));

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!size || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const map = pointers.current;
    const before = map.get(e.pointerId);
    if (!size || !before) return;
    const others = [...map].filter(([id]) => id !== e.pointerId);
    map.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const other = others[0]?.[1];
    if (!other) {
      setView((v) => panView(size, aspect, v, e.clientX - before.x, e.clientY - before.y, frameWidth));
      return;
    }
    // Two fingers: zoom by how far apart they moved, around the point between them.
    const r = e.currentTarget.getBoundingClientRect();
    const gap = (a: { x: number; y: number }) => Math.hypot(a.x - other.x, a.y - other.y) || 1;
    const factor = gap({ x: e.clientX, y: e.clientY }) / gap(before);
    const mid = { x: (e.clientX + other.x) / 2, y: (e.clientY + other.y) / 2 };
    const moved = { x: (e.clientX - before.x) / 2, y: (e.clientY - before.y) / 2 };
    const anchor = { x: (mid.x - r.left) / r.width, y: (mid.y - r.top) / r.height };
    setView((v) =>
      panView(size, aspect, zoomView(size, aspect, v, v.zoom * factor, anchor), moved.x, moved.y, r.width),
    );
  }

  function onPointerEnd(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (!size) return;
    const step = e.shiftKey ? NUDGE * 4 : NUDGE;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[e.key];
    if (move) setView((v) => panView(size, aspect, v, move[0], move[1], frameWidth));
    else if (e.key === "+" || e.key === "=") zoomTo(view.zoom * ZOOM_STEP);
    else if (e.key === "-" || e.key === "_") zoomTo(view.zoom / ZOOM_STEP);
    else if (e.key === "0") setView(fitView(size));
    else return;
    e.preventDefault();
  }

  function onAnother(e: ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (picked) setSource(picked);
  }

  async function finish() {
    if (!loaded) return;
    setSaving(true);
    try {
      const rect = cropRect(loaded.size, aspect, view);
      onDone(await cropToFile(loaded.img, rect, { aspect, maxWidth, name: source.name, opaque }), source);
    } catch {
      // Can't draw it here (very old browser): send the picture as it is.
      onDone(source, source);
    }
  }

  const at = size && frameWidth ? placement(size, aspect, view, frameWidth) : null;
  const frameStyle = { "--aspect": aspect } as CSSProperties;

  return createPortal(
    <dialog
      ref={dialog}
      className={s.dialog}
      aria-labelledby={`${ids}-title`}
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onCancel();
      }}
    >
      <h2 id={`${ids}-title`} className={s.title}>
        {title}
      </h2>
      <p id={`${ids}-hint`} className={s.hint}>
        Drag to move. Pinch, scroll or use the slider to zoom.
        <span className="visually-hidden"> With a keyboard, use the arrow keys to move and + or − to zoom.</span>
      </p>

      <div
        ref={frame}
        className={s.frame}
        style={frameStyle}
        tabIndex={0}
        role="group"
        aria-label="Picture position"
        aria-describedby={`${ids}-hint`}
        data-ready={loaded ? "" : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
      >
        {loaded && at ? (
          <img
            src={loaded.url}
            alt=""
            draggable={false}
            className={s.picture}
            style={{ width: at.width, height: at.height, transform: `translate(${at.left}px, ${at.top}px)` }}
          />
        ) : failed ? (
          <span className={s.message} role="alert">
            This picture can’t be opened here. Choose another, or upload it as it is.
          </span>
        ) : (
          <span className={s.message} role="status">
            <Spinner size={16} />
            Opening picture…
          </span>
        )}
      </div>

      <div className={s.zoom}>
        <button
          type="button"
          className={s.zoomButton}
          aria-label="Zoom out"
          disabled={!loaded || view.zoom <= 1}
          onClick={() => zoomTo(view.zoom / ZOOM_STEP)}
        >
          −
        </button>
        <input
          type="range"
          className={s.slider}
          aria-label="Zoom"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={view.zoom}
          disabled={!loaded}
          onChange={(e) => zoomTo(Number(e.target.value))}
        />
        <button
          type="button"
          className={s.zoomButton}
          aria-label="Zoom in"
          disabled={!loaded || view.zoom >= MAX_ZOOM}
          onClick={() => zoomTo(view.zoom * ZOOM_STEP)}
        >
          +
        </button>
      </div>

      <div className={s.actions}>
        <button type="button" className={s.another} disabled={saving} onClick={() => another.current?.click()}>
          Choose another
        </button>
        <input ref={another} type="file" accept={accept} hidden tabIndex={-1} onChange={onAnother} />
        <span className={s.buttons}>
          <Button variant="secondary" size="sm" disabled={saving} onClick={onCancel}>
            Cancel
          </Button>
          {failed ? (
            <Button size="sm" onClick={() => onDone(source, source)}>
              Upload as it is
            </Button>
          ) : (
            <Button size="sm" disabled={!loaded || saving} aria-busy={saving || undefined} onClick={finish}>
              {saving && <Spinner size={14} className={s.busy} />}
              {saving ? "Saving…" : "Use picture"}
            </Button>
          )}
        </span>
      </div>
    </dialog>,
    document.body,
  );
}
