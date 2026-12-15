import { eventCropUrl, eventPicture, type BloomEvent } from "@bloom/core";
import { eventPictureFiles } from "@/events/services";
import { withBase } from "./paths";

const MAX_BYTES = 8 * 1024 * 1024;
const TIMEOUT_MS = 5000;
/** Pictures served by this app where there's no public bucket (local development). */
const LOCAL = withBase("/pictures/");

/**
 * The event page's picture as bytes (the same cut the page shows), or
 * undefined when there is none or it can't be loaded. Organisers' own picture
 * addresses may be anywhere, so only https is fetched, without following
 * redirects, and only up to a size and time limit.
 */
export async function loadEventPicture(event: BloomEvent): Promise<Uint8Array | undefined> {
  const picture = eventPicture(event, "page");
  if (!picture) return undefined;
  const url = eventCropUrl(picture.url, "page", picture.crop) ?? picture.url;
  try {
    if (url.startsWith(LOCAL)) return (await eventPictureFiles().get(url.slice(LOCAL.length)))?.bytes;
    if (!url.startsWith("https://")) return undefined;
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok || Number(response.headers.get("content-length") ?? 0) > MAX_BYTES) return undefined;
    const bytes = new Uint8Array(await response.arrayBuffer());
    return bytes.byteLength <= MAX_BYTES ? bytes : undefined;
  } catch {
    return undefined;
  }
}
