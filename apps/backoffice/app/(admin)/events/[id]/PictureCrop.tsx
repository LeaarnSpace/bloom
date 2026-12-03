"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { EVENT_IMAGE_CROP_MAX, EVENT_IMAGE_SHAPES, type EventImageCrop, type EventImageShape } from "@bloom/core";
import { Notice, SubmitButton } from "@/ui";
import { savePictureCrops, type PictureCropState } from "../actions";
import s from "./picture.module.css";

type Crops = Record<EventImageShape, EventImageCrop | undefined>;

const SECTIONS: { shape: EventImageShape; title: string; help: string; width: string }[] = [
  {
    shape: "card",
    title: "Cards",
    help: "What the event cards show in the list, on both designs (210 × 208).",
    width: "15rem",
  },
  {
    shape: "page",
    title: "Event page",
    help: "The wide picture at the top of the event page, on both designs (800 × 260).",
    width: "40rem",
  },
];

// Zoomed in at most this far past filling the box.
const ZOOM_IN_MAX = 4;

// Each box has the site's shape. Drag the picture to move it and zoom with the
// slider (arrow keys move it; - and + zoom). Zoom out past "fill" to show all
// of a picture that's a different shape (a square banner in the wide box): the
// rest of the box gets a blurred copy, as on the site. Nothing changes on the
// site until Save.
export function PictureCrop({
  eventId,
  imageUrl,
  pageImageUrl,
  cardCrop,
  pageCrop,
  save = savePictureCrops,
}: {
  eventId: string;
  /** The main picture: the cards' (and the event page's unless it has its own). */
  imageUrl?: string;
  /** The event page's own picture. */
  pageImageUrl?: string;
  cardCrop?: EventImageCrop;
  pageCrop?: EventImageCrop;
  /** Replaceable for trying the editor without a signed-in session. */
  save?: typeof savePictureCrops;
}) {
  // Each box crops its own picture: cards the main one, the page its own or else that.
  const sources: Record<EventImageShape, string | undefined> = { card: imageUrl, page: pageImageUrl ?? imageUrl };
  const [sizes, setSizes] = useState<Record<string, Size>>({});
  const [crops, setCrops] = useState<Crops>({ card: cardCrop, page: pageCrop });
  const [savedAs, setSavedAs] = useState<Crops>({ card: cardCrop, page: pageCrop });
  const [result, setResult] = useState<PictureCropState>({});

  const sections = SECTIONS.filter(({ shape }) => sources[shape]);
  const sizeOf = (shape: EventImageShape) => sizes[sources[shape]!];
  // Pictures stored before cropping have no crops: start filling the box,
  // centred. Crops saved for an older box shape are fitted to the current one
  // (and can then be saved).
  const shown = (shape: EventImageShape) => {
    const natural = sizeOf(shape);
    if (!natural) return undefined;
    const crop = crops[shape];
    return crop ? fitted(shape, natural, crop) : filled(shape, natural);
  };
  const ready = sections.every(({ shape }) => sizeOf(shape));
  const changed = sections.some(({ shape }) => !same(shown(shape), savedAs[shape]));
  const measure = (url: string, img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth && !sizes[url])
      setSizes((all) => ({ ...all, [url]: { width: img.naturalWidth, height: img.naturalHeight } }));
  };

  return (
    <form
      className={s.layout}
      action={async (formData) => {
        const sent = { ...savedAs };
        for (const { shape } of sections) sent[shape] = shown(shape);
        setResult({});
        const answer = await save(eventId, {}, formData);
        setResult(answer);
        if (answer.saved) setSavedAs(sent);
      }}
    >
      {/* Loads each picture once to learn its shape. */}
      {[...new Set(sections.map(({ shape }) => sources[shape]!))].map((url) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={url}
          src={url}
          alt=""
          className={s.measure}
          ref={(img) => measure(url, img)}
          onLoad={(ev) => measure(url, ev.currentTarget)}
        />
      ))}
      {ready &&
        sections.map(({ shape, title, help, width }) => {
          const crop = shown(shape)!;
          return (
            <section key={shape} className={s.section} aria-labelledby={`crop-${shape}`}>
              <h3 id={`crop-${shape}`} className={s.sectionTitle}>
                {title}
              </h3>
              <p className={s.help}>
                {help}
                {shape === "page" && pageImageUrl && " Uses the event page’s own picture."}
              </p>
              <CropEditor
                imageUrl={sources[shape]!}
                natural={sizeOf(shape)!}
                shape={shape}
                crop={crop}
                width={width}
                label={`${title} picture`}
                onChange={(c) => setCrops((all) => ({ ...all, [shape]: c }))}
              />
              <input type="hidden" name={`${shape}Crop`} value={JSON.stringify(crop)} />
            </section>
          );
        })}

      <div className={s.save}>
        {result.error && <Notice tone="error">{result.error}</Notice>}
        {result.saved && !changed && <Notice tone="success">Crops saved. The site shows them now.</Notice>}
        <SubmitButton size="sm" disabled={!ready || !changed}>
          {changed ? "Save crops" : "Saved"}
        </SubmitButton>
      </div>
    </form>
  );
}

function CropEditor({
  imageUrl,
  natural,
  shape,
  crop,
  width,
  label,
  onChange,
}: {
  imageUrl: string;
  natural: Size;
  shape: EventImageShape;
  crop: EventImageCrop;
  width: string;
  label: string;
  onChange: (crop: EventImageCrop) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; start: EventImageCrop } | null>(null);
  const { fill, fit, min, max } = zoomRange(shape, natural);
  // Zoom is how far in from filling the box: 1 fills it, below 1 shows more.
  const zoom = fill.width / crop.width;
  const zoomTo = (z: number) => onChange(zoomed(shape, natural, crop, clamp(z, min, max)));
  const sliderId = `zoom-${shape}`;

  function begin(ev: PointerEvent<HTMLDivElement>) {
    ev.preventDefault();
    ev.currentTarget.setPointerCapture(ev.pointerId);
    ev.currentTarget.focus();
    drag.current = { x: ev.clientX, y: ev.clientY, start: crop };
  }
  function follow(ev: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    const rect = frame.current?.getBoundingClientRect();
    if (!d || !rect) return;
    // Dragging the picture right shows more of its left: the area moves left.
    const dx = ((ev.clientX - d.x) / rect.width) * d.start.width;
    const dy = ((ev.clientY - d.y) / rect.height) * d.start.height;
    onChange(place(d.start, d.start.x - dx, d.start.y - dy));
  }
  const end = () => (drag.current = null);
  function keys(ev: KeyboardEvent<HTMLDivElement>) {
    const step = (ev.shiftKey ? 0.1 : 0.02) * crop.width;
    const moves: Record<string, () => void> = {
      ArrowLeft: () => onChange(place(crop, crop.x - step, crop.y)),
      ArrowRight: () => onChange(place(crop, crop.x + step, crop.y)),
      ArrowUp: () => onChange(place(crop, crop.x, crop.y - step)),
      ArrowDown: () => onChange(place(crop, crop.x, crop.y + step)),
      "-": () => zoomTo(zoom / 1.1),
      "+": () => zoomTo(zoom * 1.1),
      "=": () => zoomTo(zoom * 1.1),
    };
    const move = moves[ev.key];
    if (!move) return;
    ev.preventDefault();
    move();
  }

  return (
    <div className={s.editor} style={{ maxWidth: width }}>
      <div className={s.stage}>
        <div
          ref={frame}
          className={s.frame}
          style={{ aspectRatio: `${EVENT_IMAGE_SHAPES[shape].width} / ${EVENT_IMAGE_SHAPES[shape].height}` }}
          role="group"
          aria-label={`${label}. Drag or use the arrow keys to move it, minus and plus to zoom.`}
          tabIndex={0}
          onKeyDown={keys}
          onPointerDown={begin}
          onPointerMove={follow}
          onPointerUp={end}
          onPointerCancel={end}
        >
          {/* The blurred fill the site shows where a zoomed-out picture doesn't reach. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt="" className={s.fill} draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt="" className={s.picture} draggable={false} style={placement(crop)} />
          <span className={s.outline} aria-hidden />
        </div>
      </div>
      <div className={s.controls}>
        <label htmlFor={sliderId} className={s.zoomLabel}>
          Zoom
        </label>
        <button type="button" className={s.zoomStep} onClick={() => zoomTo(zoom / 1.1)} aria-label="Zoom out">
          −
        </button>
        <input
          id={sliderId}
          type="range"
          className={s.slider}
          // 0–1000 on a logarithmic scale, so each step zooms by the same amount.
          // Whole numbers: a fractional value can fall a hair outside min and
          // max, and the browser would then block Save.
          min={0}
          max={SLIDER_STEPS}
          step={1}
          value={toSlider(zoom, min, max)}
          aria-valuetext={`${Math.round(zoom * 100)}%`}
          onChange={(ev) => zoomTo(fromSlider(Number(ev.target.value), min, max))}
        />
        <button type="button" className={s.zoomStep} onClick={() => zoomTo(zoom * 1.1)} aria-label="Zoom in">
          +
        </button>
      </div>
      <div className={s.presets}>
        <button
          type="button"
          className={s.preset}
          aria-pressed={same(crop, fit)}
          onClick={() => onChange(fit)}
          disabled={same(fit, fill)}
        >
          Show whole picture
        </button>
        <button type="button" className={s.preset} aria-pressed={same(crop, fill)} onClick={() => onChange(fill)}>
          Fill the box
        </button>
      </div>
    </div>
  );
}

// ---- Crop arithmetic (thousandths of the picture's width and height)

type Size = { width: number; height: number };

/** Crop width per unit of crop height, so the area has the shape's proportions on this picture. */
const widthPerHeight = (shape: EventImageShape, natural: Size) =>
  (EVENT_IMAGE_SHAPES[shape].width / EVENT_IMAGE_SHAPES[shape].height) * (natural.height / natural.width);

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

/** The picture placed in its box so the crop's area fills the box. */
const placement = (crop: EventImageCrop) => ({
  width: `${(1000 / crop.width) * 100}%`,
  height: `${(1000 / crop.height) * 100}%`,
  left: `${-(crop.x / crop.width) * 100}%`,
  top: `${-(crop.y / crop.height) * 100}%`,
});

/**
 * The crop moved to (x, y). Where it's smaller than the picture it stays
 * inside it; where it's larger (zoomed out), the picture stays inside it, so
 * the fill only ever shows when the picture can't cover the box.
 */
function place(crop: EventImageCrop, x: number, y: number): EventImageCrop {
  const range = (size: number) => [Math.min(0, 1000 - size), Math.max(0, 1000 - size)] as const;
  const [x0, x1] = range(crop.width);
  const [y0, y1] = range(crop.height);
  return { ...crop, x: Math.round(clamp(x, x0, x1)), y: Math.round(clamp(y, y0, y1)) };
}

/** A crop `width` wide, centred on (cx, cy), of the shape's proportions. */
function around(shape: EventImageShape, natural: Size, cx: number, cy: number, width: number): EventImageCrop {
  const w = Math.round(Math.min(width, EVENT_IMAGE_CROP_MAX));
  const h = Math.round(Math.min(w / widthPerHeight(shape, natural), EVENT_IMAGE_CROP_MAX));
  return place({ x: 0, y: 0, width: w, height: h }, cx - w / 2, cy - h / 2);
}

/** The crop in the box's current shape: as it is, or the same width and centre re-shaped. */
function fitted(shape: EventImageShape, natural: Size, crop: EventImageCrop): EventImageCrop {
  const height = crop.width / widthPerHeight(shape, natural);
  if (Math.abs(height - crop.height) <= 2) return crop;
  return around(shape, natural, crop.x + crop.width / 2, crop.y + crop.height / 2, crop.width);
}

/** Filling the box, centred: the largest area inside the picture. */
function filled(shape: EventImageShape, natural: Size): EventImageCrop {
  return around(shape, natural, 500, 500, Math.min(1000, 1000 * widthPerHeight(shape, natural)));
}

/** The zoom range: from showing the whole picture to ZOOM_IN_MAX past filling the box. */
function zoomRange(shape: EventImageShape, natural: Size) {
  const ratio = widthPerHeight(shape, natural);
  const fill = filled(shape, natural);
  const fit = around(shape, natural, 500, 500, Math.max(1000, 1000 * ratio));
  return { fill, fit, min: fill.width / fit.width, max: ZOOM_IN_MAX };
}

/** The crop zoomed to `zoom` (1 fills the box), keeping its centre. */
function zoomed(shape: EventImageShape, natural: Size, crop: EventImageCrop, zoom: number): EventImageCrop {
  const fill = filled(shape, natural);
  return around(shape, natural, crop.x + crop.width / 2, crop.y + crop.height / 2, fill.width / zoom);
}

const SLIDER_STEPS = 1000;
const toSlider = (zoom: number, min: number, max: number) =>
  max === min ? 0 : Math.round(clamp(Math.log(zoom / min) / Math.log(max / min), 0, 1) * SLIDER_STEPS);
const fromSlider = (value: number, min: number, max: number) => min * (max / min) ** (value / SLIDER_STEPS);

const same = (a: EventImageCrop | undefined, b: EventImageCrop | undefined) =>
  !!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
