"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { EVENT_IMAGE_SHAPES, type EventImageCrop, type EventImageShape } from "@bloom/core";
import { Notice, SubmitButton } from "@/ui";
import { savePictureCrops, type PictureCropState } from "../actions";
import s from "./picture.module.css";

type Crops = Record<EventImageShape, EventImageCrop | undefined>;

const SECTIONS: { shape: EventImageShape; title: string; help: string; preview: { width: number; height: number } }[] =
  [
    {
      shape: "card",
      title: "Cards",
      help: "What the event cards show in the list, on both designs.",
      preview: { width: 180, height: 190 },
    },
    {
      shape: "page",
      title: "Event page",
      help: "The wide picture at the top of the event page, on both designs.",
      preview: { width: 400, height: 130 },
    },
  ];

// The smallest box, as a share of the picture's shorter side.
const MIN = 150;

// Drag the box over the part of the picture to show (drag the corner to resize;
// arrow keys move it, - and + resize). Its shape is fixed to the box on the
// site, so exactly that area shows. Nothing changes on the site until Save.
export function PictureCrop({
  eventId,
  imageUrl,
  cardCrop,
  pageCrop,
  save = savePictureCrops,
}: {
  eventId: string;
  imageUrl: string;
  cardCrop?: EventImageCrop;
  pageCrop?: EventImageCrop;
  /** Replaceable for trying the editor without a signed-in session. */
  save?: typeof savePictureCrops;
}) {
  const [natural, setNatural] = useState<{ width: number; height: number }>();
  const [crops, setCrops] = useState<Crops>({ card: cardCrop, page: pageCrop });
  const [savedAs, setSavedAs] = useState<Crops>({ card: cardCrop, page: pageCrop });
  const [result, setResult] = useState<PictureCropState>({});

  // Pictures stored before cropping have no crops: start from the largest centred box.
  const shown = (shape: EventImageShape) => crops[shape] ?? (natural && centred(shape, natural));
  const changed = SECTIONS.some(({ shape }) => !same(shown(shape), savedAs[shape]));

  return (
    <form
      className={s.layout}
      action={async (formData) => {
        const sent = { card: shown("card"), page: shown("page") };
        setResult({});
        const answer = await save(eventId, {}, formData);
        setResult(answer);
        if (answer.saved) setSavedAs(sent);
      }}
    >
      {/* Loads the picture once to learn its shape. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt=""
        className={s.measure}
        ref={(img) => {
          if (img?.complete && img.naturalWidth && !natural)
            setNatural({ width: img.naturalWidth, height: img.naturalHeight });
        }}
        onLoad={(ev) => setNatural({ width: ev.currentTarget.naturalWidth, height: ev.currentTarget.naturalHeight })}
      />
      {natural &&
        SECTIONS.map(({ shape, title, help, preview }) => {
          const crop = shown(shape)!;
          return (
            <section key={shape} className={s.section} aria-labelledby={`crop-${shape}`}>
              <h3 id={`crop-${shape}`} className={s.sectionTitle}>
                {title}
              </h3>
              <p className={s.help}>{help}</p>
              <div className={s.row}>
                <CropBox
                  imageUrl={imageUrl}
                  natural={natural}
                  shape={shape}
                  crop={crop}
                  label={`${title} crop`}
                  onChange={(c) => setCrops((all) => ({ ...all, [shape]: c }))}
                />
                <figure className={s.preview}>
                  <span className={s.box} style={preview}>
                    <CroppedImage imageUrl={imageUrl} crop={crop} />
                  </span>
                  <figcaption className={s.caption}>How it shows on the site</figcaption>
                </figure>
              </div>
              <input type="hidden" name={`${shape}Crop`} value={JSON.stringify(crop)} />
            </section>
          );
        })}

      <div className={s.save}>
        {result.error && <Notice tone="error">{result.error}</Notice>}
        {result.saved && !changed && <Notice tone="success">Crops saved. The site shows them now.</Notice>}
        <SubmitButton size="sm" disabled={!natural || !changed}>
          {changed ? "Save crops" : "Saved"}
        </SubmitButton>
      </div>
    </form>
  );
}

/** The crop's area filling its box exactly (the box has the crop's shape). */
function CroppedImage({ imageUrl, crop }: { imageUrl: string; crop: EventImageCrop }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageUrl}
      alt=""
      className={s.cropped}
      style={{
        width: `${(1000 / crop.width) * 100}%`,
        height: `${(1000 / crop.height) * 100}%`,
        left: `${-(crop.x / crop.width) * 100}%`,
        top: `${-(crop.y / crop.height) * 100}%`,
      }}
    />
  );
}

function CropBox({
  imageUrl,
  natural,
  shape,
  crop,
  label,
  onChange,
}: {
  imageUrl: string;
  natural: { width: number; height: number };
  shape: EventImageShape;
  crop: EventImageCrop;
  label: string;
  onChange: (crop: EventImageCrop) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: "move" | "resize"; startX: number; startY: number; start: EventImageCrop } | null>(null);

  function begin(ev: PointerEvent<HTMLElement>, mode: "move" | "resize") {
    ev.preventDefault();
    ev.stopPropagation();
    ev.currentTarget.setPointerCapture(ev.pointerId);
    drag.current = { mode, startX: ev.clientX, startY: ev.clientY, start: crop };
  }
  function follow(ev: PointerEvent<HTMLElement>) {
    const d = drag.current;
    const rect = frame.current?.getBoundingClientRect();
    if (!d || !rect) return;
    const dx = ((ev.clientX - d.startX) / rect.width) * 1000;
    const dy = ((ev.clientY - d.startY) / rect.height) * 1000;
    onChange(
      d.mode === "move"
        ? place(d.start, d.start.x + dx, d.start.y + dy)
        : sized(shape, natural, d.start, d.start.width + Math.max(dx, dy * widthPerHeight(shape, natural))),
    );
  }
  function end() {
    drag.current = null;
  }
  function keys(ev: KeyboardEvent<HTMLDivElement>) {
    const step = ev.shiftKey ? 50 : 10;
    const moves: Record<string, () => EventImageCrop> = {
      ArrowLeft: () => place(crop, crop.x - step, crop.y),
      ArrowRight: () => place(crop, crop.x + step, crop.y),
      ArrowUp: () => place(crop, crop.x, crop.y - step),
      ArrowDown: () => place(crop, crop.x, crop.y + step),
      "-": () => sized(shape, natural, crop, crop.width - step),
      "+": () => sized(shape, natural, crop, crop.width + step),
      "=": () => sized(shape, natural, crop, crop.width + step),
    };
    const move = moves[ev.key];
    if (!move) return;
    ev.preventDefault();
    onChange(move());
  }

  return (
    <div ref={frame} className={s.frame}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageUrl} alt="" className={s.source} draggable={false} />
      <div
        className={s.cropBox}
        style={{
          left: `${crop.x / 10}%`,
          top: `${crop.y / 10}%`,
          width: `${crop.width / 10}%`,
          height: `${crop.height / 10}%`,
        }}
        role="group"
        aria-label={`${label}. Arrow keys move it, minus and plus resize it.`}
        tabIndex={0}
        onKeyDown={keys}
        onPointerDown={(ev) => begin(ev, "move")}
        onPointerMove={follow}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <span
          className={s.handle}
          aria-hidden
          onPointerDown={(ev) => begin(ev, "resize")}
          onPointerMove={follow}
          onPointerUp={end}
          onPointerCancel={end}
        />
      </div>
    </div>
  );
}

// ---- Crop arithmetic (thousandths of the picture's width and height)

/** Crop width per unit of crop height, so the area has the shape's proportions on this picture. */
const widthPerHeight = (shape: EventImageShape, natural: { width: number; height: number }) =>
  (EVENT_IMAGE_SHAPES[shape].width / EVENT_IMAGE_SHAPES[shape].height) * (natural.height / natural.width);

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

/** The crop moved to (x, y), kept inside the picture. */
function place(crop: EventImageCrop, x: number, y: number): EventImageCrop {
  return {
    ...crop,
    x: Math.round(clamp(x, 0, 1000 - crop.width)),
    y: Math.round(clamp(y, 0, 1000 - crop.height)),
  };
}

/** The crop resized to `width` (its shape kept), anchored at its top left, kept inside the picture. */
function sized(
  shape: EventImageShape,
  natural: { width: number; height: number },
  crop: EventImageCrop,
  width: number,
): EventImageCrop {
  const ratio = widthPerHeight(shape, natural);
  const largest = Math.min(1000 - crop.x, (1000 - crop.y) * ratio);
  const smallest = Math.min(largest, MIN * Math.min(1, ratio));
  const w = clamp(width, smallest, largest);
  return { x: crop.x, y: crop.y, width: Math.round(w), height: Math.min(1000 - crop.y, Math.round(w / ratio)) };
}

/** The largest crop of the shape, centred. */
function centred(shape: EventImageShape, natural: { width: number; height: number }): EventImageCrop {
  const ratio = widthPerHeight(shape, natural);
  const width = Math.min(1000, 1000 * ratio);
  const height = width / ratio;
  return {
    x: Math.round((1000 - width) / 2),
    y: Math.round((1000 - height) / 2),
    width: Math.round(width),
    height: Math.round(height),
  };
}

const same = (a: EventImageCrop | undefined, b: EventImageCrop | undefined) =>
  !!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
