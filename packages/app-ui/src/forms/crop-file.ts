// Browser side of cropping: drawing the kept area to a file, and putting a
// file into a real <input type="file"> so the form sends it as if picked.
import { outputSize, renamed, type CropRect } from "./crop";

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Draws `rect` of the picture at most `maxWidth` wide and saves it as WebP, or
 * where the browser can't, JPEG (on white, when `opaque`) or PNG.
 */
export async function cropToFile(
  img: HTMLImageElement,
  rect: CropRect,
  opts: { aspect: number; maxWidth: number; name: string; opaque: boolean },
): Promise<File> {
  const size = outputSize(rect, opts.aspect, opts.maxWidth);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (opts.opaque) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, size.width, size.height);
  }
  ctx.drawImage(img, rect.x, rect.y, rect.width, rect.height, 0, 0, size.width, size.height);

  // Browsers without WebP encoding hand back a PNG instead.
  let blob = await toBlob(canvas, "image/webp", 0.85);
  if (blob?.type !== "image/webp") blob = await toBlob(canvas, opts.opaque ? "image/jpeg" : "image/png", 0.85);
  if (!blob) throw new Error("The picture could not be saved");
  return new File([blob], renamed(opts.name, blob.type), { type: blob.type, lastModified: Date.now() });
}

/** Whether a file input's files can be set from script (DataTransfer). */
export function canSetFiles(): boolean {
  try {
    return typeof DataTransfer === "function" && !!new DataTransfer().files;
  } catch {
    return false;
  }
}

/** Puts `file` (or nothing) into the input. False if the browser won't allow it. */
export function setInputFile(input: HTMLInputElement, file: File | null): boolean {
  try {
    const transfer = new DataTransfer();
    if (file) transfer.items.add(file);
    input.files = transfer.files;
    return input.files?.length === (file ? 1 : 0);
  } catch {
    if (!file) input.value = "";
    return false;
  }
}
