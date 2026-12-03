import { randomUUID } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import {
  EVENT_IMAGE_SHAPES,
  eventCropFile,
  type EventImageCrop,
  type EventImageShape,
  type FileStorage,
  type PublicFiles,
} from "@bloom/core";
import { cropPicture, pictureSizes, suggestArea, UnreadableImageError } from "@bloom/media";
import { env } from "./env";

// Event pictures: taken from the organiser's page (its link-preview picture),
// or uploaded by the team. Either way Bloom keeps its own copy, one WebP 1280px
// wide with the metadata removed, so the site never depends on another site's
// address. They're the organiser's own promotional pictures, so the copy is
// public straight away (under an unguessable key), even while the event waits.
//
// Next to it Bloom keeps the cropped copies the site shows: the card picture
// and the event page cover (EVENT_IMAGE_SHAPES), each cut from the area chosen
// in the back office, or a suggested area at first. An event may have a second
// picture just for its page (pageImageUrl); then the page cover is cut from
// that one, and the main picture only gets the card copy.
//
// The back office fetches addresses people typed, so every fetch here is https
// only, refuses addresses inside a private network, stops after a few seconds
// and gives up past a size limit.

export const EVENT_PICTURE_WIDTH = 1280;

export type EventCrops = Record<"imageCardCrop" | "imagePageCrop", EventImageCrop>;
const CROP_FIELDS = { card: "imageCardCrop", page: "imagePageCrop" } as const satisfies Record<
  EventImageShape,
  keyof EventCrops
>;
const SHAPES = Object.keys(CROP_FIELDS) as EventImageShape[];

/** A stored picture: its address and the areas its cropped copies show (one per box it was cut for). */
export interface StoredPicture extends Partial<EventCrops> {
  imageUrl: string;
}

/** An event's pictures: the main one, and the event page's own if it has one. */
type EventPictures = { imageUrl?: string; pageImageUrl?: string } & Partial<EventCrops>;

/** The picture a box is cut from: cards from the main picture; the page from its own, else that. */
const sourceOf = (event: EventPictures, shape: EventImageShape) =>
  shape === "page" ? (event.pageImageUrl ?? event.imageUrl) : event.imageUrl;
/** Pictures fetched from a page. */
export const EVENT_PICTURE_MAX_BYTES = 5 * 1024 * 1024;
/** Pictures uploaded in the form (server actions take bodies up to 4 MB). */
export const EVENT_PICTURE_UPLOAD_MAX_BYTES = 3 * 1024 * 1024;
const PAGE_MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;
// What a link-preview fetcher sends; some sites only show preview tags to these.
const USER_AGENT = "Mozilla/5.0 (compatible; BloomLinkPreview/1.0; +https://bloom.ng)";

export class PictureError extends Error {}

interface PictureStores {
  files: FileStorage;
  publicFiles?: PublicFiles;
}

// ---- Safe fetching

function isPrivateAddress(ip: string): boolean {
  const v4 = ip.startsWith("::ffff:") ? ip.slice(7) : ip;
  if (isIP(v4) === 4) {
    const [a = 0, b = 0] = v4.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  return v6 === "::" || v6 === "::1" || /^f[cd]/.test(v6) || /^fe[89ab]/.test(v6) || v6.startsWith("ff");
}

async function checkAddress(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new PictureError("That isn’t a full web address.");
  }
  if (url.protocol !== "https:") throw new PictureError("Only https:// links can be used.");
  if (url.username || url.password) throw new PictureError("That link can’t be used.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true }).catch(() => [])).map((a) => a.address);
  if (!addresses.length) throw new PictureError(`${url.hostname} couldn’t be found.`);
  if (addresses.some(isPrivateAddress)) throw new PictureError("That link can’t be used.");
  return url;
}

/** GET with every redirect checked like the first address; the body is cut off at `maxBytes`. */
async function safeGet(raw: string, maxBytes: number, accept: string) {
  let url = await checkAddress(raw);
  for (let hop = 0; ; hop++) {
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": USER_AGENT, Accept: accept },
    }).catch((error: unknown) => {
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      throw new PictureError(
        timedOut ? `${url.hostname} took too long to answer.` : `${url.hostname} couldn’t be reached.`,
      );
    });
    const next = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && next) {
      if (hop >= MAX_REDIRECTS) throw new PictureError("That link redirects too many times.");
      await response.body?.cancel();
      url = await checkAddress(new URL(next, url).href);
      continue;
    }
    if (!response.ok) throw new PictureError(`${url.hostname} answered with an error (${response.status}).`);
    const declared = Number(response.headers.get("content-length") ?? 0);
    if (declared > maxBytes) throw new PictureError("That file is too large.");
    const bytes = await readCapped(response, maxBytes);
    return { url, bytes, contentType: response.headers.get("content-type") ?? "" };
  }
}

async function readCapped(response: Response, maxBytes: number): Promise<Uint8Array> {
  const reader = response.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new PictureError("That file is too large.");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

// ---- Finding the picture on a page

// Pictures that are a site's own chrome, never an event's (Instagram serves
// its logo to anyone not signed in).
const GENERIC = [/static\.cdninstagram\.com\/rsrc\.php/i];

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

/** The page's link-preview picture (og:image, else twitter:image), as a full address. */
export function previewPicture(html: string, pageUrl: URL): string | undefined {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  const content = (names: string[]) => {
    for (const tag of tags) {
      const key = tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
      const value = tag.match(/\bcontent\s*=\s*["']([^"']+)["']/i)?.[1];
      if (key && value && names.includes(key)) return decode(value.trim());
    }
  };
  const found =
    content(["og:image:secure_url", "og:image", "og:image:url"]) ?? content(["twitter:image", "twitter:image:src"]);
  if (!found) return undefined;
  try {
    const url = new URL(found, pageUrl).href;
    return GENERIC.some((g) => g.test(url)) ? undefined : url;
  } catch {
    return undefined;
  }
}

// ---- Keeping Bloom's copy

const keyFor = () => `events/${randomUUID()}`;
const fileKey = (key: string) => `${key}/w${EVENT_PICTURE_WIDTH}.webp`;
const target = (stores: PictureStores) => (stores.publicFiles ? stores.publicFiles.storage : stores.files);
/** The storage key of a picture this module stored, from its address; undefined for any other address. */
const ownKey = (stores: PictureStores, address: string | undefined) => {
  const key = address?.match(/(events\/[0-9a-f-]{36})\/w\d+\.webp$/)?.[1];
  return key && address === addressOf(stores, key) ? key : undefined;
};

async function putCrops(stores: PictureStores, key: string, bytes: Uint8Array, crops: Partial<EventCrops>) {
  await Promise.all(
    SHAPES.map(async (shape) => {
      const crop = crops[CROP_FIELDS[shape]];
      if (!crop) return;
      await target(stores).put({
        key: `${key}/${eventCropFile(shape, crop)}`,
        name: `${shape}.webp`,
        contentType: "image/webp",
        bytes: await cropPicture(bytes, crop, EVENT_IMAGE_SHAPES[shape]),
      });
    }),
  );
}

const cropKeys = (key: string, crops: Partial<EventCrops>) =>
  SHAPES.flatMap((shape) => {
    const crop = crops[CROP_FIELDS[shape]];
    return crop ? [`${key}/${eventCropFile(shape, crop)}`] : [];
  });

async function removeFiles(stores: PictureStores, keys: string[]) {
  await Promise.all(keys.map((k) => target(stores).remove(k)));
  await stores.publicFiles?.purge?.(keys.map((k) => `${stores.publicFiles!.baseUrl}/${k}`));
}

/** Where the site loads a stored picture from: the public bucket, or (locally) through the site. */
const addressOf = (stores: PictureStores, key: string) =>
  stores.publicFiles
    ? `${stores.publicFiles.baseUrl}/${fileKey(key)}`
    : `${env.siteUrl}/events/pictures/${fileKey(key)}`;

/**
 * Stores a picture (any common format) as Bloom's copy, with a cropped copy
 * for each box it's for (both unless told), cut from suggested areas (the
 * busiest part, as large as fits).
 */
export async function storeEventPicture(
  stores: PictureStores,
  name: string,
  bytes: Uint8Array,
  shapes: EventImageShape[] = SHAPES,
): Promise<StoredPicture> {
  let full: Uint8Array;
  const crops: Partial<EventCrops> = {};
  try {
    full = (await pictureSizes(bytes, [EVENT_PICTURE_WIDTH]))[EVENT_PICTURE_WIDTH];
    for (const shape of shapes) crops[CROP_FIELDS[shape]] = await suggestArea(full, EVENT_IMAGE_SHAPES[shape]);
  } catch (error) {
    if (error instanceof UnreadableImageError) throw new PictureError("That file couldn’t be read as a picture.");
    throw error;
  }
  const key = keyFor();
  await target(stores).put({ key: fileKey(key), name, contentType: "image/webp", bytes: full });
  await putCrops(stores, key, full, crops);
  return { imageUrl: addressOf(stores, key), ...crops };
}

/** The organiser page's picture, stored as Bloom's copy. Throws PictureError with a reason. */
export async function pictureFromPage(
  stores: PictureStores,
  pageUrl: string,
  shapes: EventImageShape[] = SHAPES,
): Promise<StoredPicture> {
  const page = await safeGet(pageUrl, PAGE_MAX_BYTES, "text/html,application/xhtml+xml");
  const found = previewPicture(new TextDecoder().decode(page.bytes), page.url);
  if (!found) {
    throw new PictureError(
      /(^|\.)instagram\.com$/i.test(page.url.hostname)
        ? "Instagram doesn’t share pictures with other sites. Save the picture from the post and upload it."
        : `${page.url.hostname} doesn’t offer a picture for this page. Upload one instead.`,
    );
  }
  const picture = await safeGet(found, EVENT_PICTURE_MAX_BYTES, "image/avif,image/webp,image/png,image/jpeg,image/*");
  if (picture.contentType && !picture.contentType.startsWith("image/"))
    throw new PictureError("The page’s picture link doesn’t lead to a picture.");
  return storeEventPicture(stores, picture.url.pathname.split("/").pop() || "picture", picture.bytes, shapes);
}

/** The stored file of a picture this module stored. Throws PictureError when it isn't one. */
async function storedFile(stores: PictureStores, url: string | undefined) {
  const key = ownKey(stores, url);
  if (!key) throw new PictureError("Only pictures Bloom keeps can be cropped. Upload it again first.");
  const found = await target(stores).get(fileKey(key));
  if (!found) throw new PictureError("The picture file is missing. Upload it again.");
  return { key, bytes: found.bytes };
}

/**
 * Cuts new cropped copies from the areas chosen in the back office (each from
 * the picture its box shows), then deletes the copies they replace.
 */
export async function recropEventPicture(
  stores: PictureStores,
  event: EventPictures,
  crops: Partial<EventCrops>,
): Promise<void> {
  for (const shape of SHAPES) {
    const crop = crops[CROP_FIELDS[shape]];
    if (!crop) continue;
    const { key, bytes } = await storedFile(stores, sourceOf(event, shape));
    await putCrops(stores, key, bytes, { [CROP_FIELDS[shape]]: crop });
    const old = event[CROP_FIELDS[shape]];
    if (old && eventCropFile(shape, old) !== eventCropFile(shape, crop))
      await removeFiles(stores, [`${key}/${eventCropFile(shape, old)}`]);
  }
}

/** Cuts a box's copy of a stored picture from a suggested area (e.g. the page's own picture was removed). */
export async function suggestCrop(stores: PictureStores, url: string, shape: EventImageShape): Promise<EventImageCrop> {
  const { key, bytes } = await storedFile(stores, url);
  const crop = await suggestArea(bytes, EVENT_IMAGE_SHAPES[shape]);
  await putCrops(stores, key, bytes, { [CROP_FIELDS[shape]]: crop });
  return crop;
}

/** Deletes one picture this module stored, with its cropped copies; addresses from anywhere else are left alone. */
export async function removePicture(
  stores: PictureStores,
  url: string | undefined,
  crops: Partial<EventCrops>,
): Promise<void> {
  const key = ownKey(stores, url);
  if (!key) return;
  // w480: the card copy pictures stored before cropping had.
  await removeFiles(stores, [fileKey(key), `${key}/w480.webp`, ...cropKeys(key, crops)]);
}

/** Deletes one box's cropped copy of a stored picture (the page got its own picture). */
export async function removeCrop(
  stores: PictureStores,
  url: string | undefined,
  shape: EventImageShape,
  crop: EventImageCrop | undefined,
): Promise<void> {
  const key = ownKey(stores, url);
  if (key && crop) await removeFiles(stores, [`${key}/${eventCropFile(shape, crop)}`]);
}

/** Deletes all of an event's pictures (the main one and the page's own). */
export async function removeEventPicture(stores: PictureStores, event: EventPictures): Promise<void> {
  await removePicture(stores, event.imageUrl, event);
  if (event.pageImageUrl && event.pageImageUrl !== event.imageUrl)
    await removePicture(stores, event.pageImageUrl, event);
}
