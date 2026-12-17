// Crop maths for ImageCropper, in the picture's own pixels. The view is the
// part of the picture inside the frame: its centre and a zoom, where zoom 1 is
// the largest frame-shaped area that fits (the picture fills the frame).

export interface ImageSize {
  width: number;
  height: number;
}

export interface CropView {
  zoom: number;
  cx: number;
  cy: number;
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const MAX_ZOOM = 4;

/** Width and height (picture pixels) of the area shown at `zoom`. */
function area(img: ImageSize, aspect: number, zoom: number) {
  const width = Math.min(img.width, img.height * aspect) / zoom;
  return { width, height: width / aspect };
}

const between = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** The starting view: the picture fills the frame, centred. */
export const fitView = (img: ImageSize): CropView => ({ zoom: 1, cx: img.width / 2, cy: img.height / 2 });

/** Keeps the zoom in range and the frame inside the picture. */
export function clampView(img: ImageSize, aspect: number, view: CropView): CropView {
  const zoom = between(view.zoom, 1, MAX_ZOOM);
  const { width, height } = area(img, aspect, zoom);
  return {
    zoom,
    cx: between(view.cx, width / 2, img.width - width / 2),
    cy: between(view.cy, height / 2, img.height - height / 2),
  };
}

/** The part of the picture to keep. */
export function cropRect(img: ImageSize, aspect: number, view: CropView): CropRect {
  const { zoom, cx, cy } = clampView(img, aspect, view);
  const { width, height } = area(img, aspect, zoom);
  return { x: cx - width / 2, y: cy - height / 2, width, height };
}

/** Moves the picture by (dx, dy) screen pixels in a frame `frameWidth` pixels wide. */
export function panView(
  img: ImageSize,
  aspect: number,
  view: CropView,
  dx: number,
  dy: number,
  frameWidth: number,
): CropView {
  if (frameWidth <= 0) return view;
  const perPixel = area(img, aspect, view.zoom).width / frameWidth;
  return clampView(img, aspect, { ...view, cx: view.cx - dx * perPixel, cy: view.cy - dy * perPixel });
}

/**
 * Zooms to `zoom`, keeping the point at `anchor` (fractions of the frame,
 * 0.5/0.5 is the middle) where it is, as a pinch or wheel does.
 */
export function zoomView(
  img: ImageSize,
  aspect: number,
  view: CropView,
  zoom: number,
  anchor = { x: 0.5, y: 0.5 },
): CropView {
  const before = area(img, aspect, view.zoom);
  const after = area(img, aspect, between(zoom, 1, MAX_ZOOM));
  const px = view.cx - before.width / 2 + anchor.x * before.width;
  const py = view.cy - before.height / 2 + anchor.y * before.height;
  return clampView(img, aspect, {
    zoom,
    cx: px + after.width / 2 - anchor.x * after.width,
    cy: py + after.height / 2 - anchor.y * after.height,
  });
}

/** Where to draw the picture in a frame `frameWidth` screen pixels wide. */
export function placement(img: ImageSize, aspect: number, view: CropView, frameWidth: number) {
  const rect = cropRect(img, aspect, view);
  const scale = frameWidth / rect.width;
  return { width: img.width * scale, height: img.height * scale, left: -rect.x * scale, top: -rect.y * scale };
}

/** Output size: at most `maxWidth` wide, never larger than the area kept. */
export function outputSize(rect: CropRect, aspect: number, maxWidth: number): ImageSize {
  const width = Math.max(1, Math.round(Math.min(maxWidth, rect.width)));
  return { width, height: Math.max(1, Math.round(width / aspect)) };
}

const EXTENSIONS: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };

/** The original name with the extension of the new type ("IMG_1.HEIC" → "IMG_1.jpg"). */
export function renamed(name: string, type: string): string {
  const base = name.replace(/\.[^./\\]*$/, "").trim() || "picture";
  return `${base}.${EXTENSIONS[type] ?? "jpg"}`;
}
