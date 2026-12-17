"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { refreshSite } from "@bloom/next-app/site-refresh";
import { requireAdmin } from "@/lib/auth";
import { quietly } from "@/lib/quietly";
import { parseEventForm } from "@/lib/event-input";
import { alreadyDecided, NOTE_MAX, parseDecision } from "@/lib/review";
import {
  EVENT_PICTURE_UPLOAD_MAX_BYTES,
  pictureFromPage,
  PictureError,
  recropEventPicture,
  removeCrop,
  removeEventPicture,
  removePicture,
  storeEventPicture,
  suggestCrop,
} from "@/lib/event-picture";
import {
  isEventImageCrop,
  type EventImageShape,
  formFailure,
  formFile,
  formValues,
  formText as text,
  type FormState,
} from "@bloom/core";
import { eventPictureStores, eventServices, locations } from "@/services";
import { logDecision } from "../_components/decide";

const eventPath = (id: string) => `/events/${encodeURIComponent(id)}`;

// Only approved events are ever public, so the site is refreshed only when one
// was or becomes approved.
const refreshIfPublic = (...statuses: (string | undefined)[]) => {
  if (statuses.includes("approved")) refreshSite("events");
};

export async function reviewEvent(id: string, state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = parseDecision(formData, "organiser");
  if (!parsed.ok) return formFailure(state, { errors: { note: parsed.error }, values: formValues(formData) });
  const current = await eventServices().events.getById(id);
  if (!current) return formFailure(state, { message: "This event no longer exists." });
  const repeat = alreadyDecided(current.status, parsed.decision);
  if (repeat) return formFailure(state, { message: repeat });
  const saved = await eventServices().events.review(id, parsed.decision);
  if (!saved) return formFailure(state, { message: "This event no longer exists." });
  await logDecision(admin, "event", id, parsed.decision);
  refreshIfPublic(current.status, saved.status);
  redirect(`${eventPath(id)}?decided=${parsed.decision.status}`);
}

// Creates an event (eventId null) or edits one. New events wait in the queue
// unless the admin approves them now; edits keep the current status.
export async function saveEvent(eventId: string | null, state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const values = formValues(formData);
  const parsed = parseEventForm(formData);
  if (!parsed.ok)
    return formFailure(state, { message: "Check the highlighted fields.", errors: parsed.errors, values });
  const { input, submitterEmail, sourceUrl } = parsed.form;
  const { events } = eventServices();
  const existing = eventId ? await events.getById(eventId) : null;
  if (eventId && !existing) return formFailure(state, { message: "This event no longer exists.", values });
  // A new area joins the state's list; one already there keeps its spelling.
  if (input.state && input.area) input.area = await locations().addArea(input.state, input.area);

  // Two pictures: the main one (cards, and the event page unless it has its
  // own) and an optional one just for the event page. For each, an upload
  // wins; else the current one unless removed. With no main picture at all,
  // saving takes the organiser page's. Bloom always keeps its own copies.
  const stores = eventPictureStores();
  let pictureNote: string | undefined;
  if (formData.get("removePicture") === "on") input.imageUrl = undefined;
  if (formData.get("removePagePicture") === "on") input.pageImageUrl = undefined;
  // The crops aren't in the form (they're set on the event page): a picture
  // that stays keeps its own.
  const pageSource = (e: { imageUrl?: string; pageImageUrl?: string }) => e.pageImageUrl ?? e.imageUrl;
  input.imageCardCrop = existing?.imageUrl && existing.imageUrl === input.imageUrl ? existing.imageCardCrop : undefined;
  input.imagePageCrop =
    existing && pageSource(existing) && pageSource(existing) === pageSource(input) ? existing.imagePageCrop : undefined;

  const pictureFailed = (field: string, message: string) =>
    formFailure(state, { message: "Check the highlighted fields.", errors: { [field]: message }, values });
  const pageUpload = formFile(formData, "pagePicture");
  if (pageUpload) {
    const problem = uploadProblem(pageUpload);
    if (problem) return pictureFailed("pagePicture", problem);
    try {
      const stored = await storeEventPicture(stores, pageUpload.name, await bytesOf(pageUpload), ["page"]);
      Object.assign(input, { pageImageUrl: stored.imageUrl, imagePageCrop: stored.imagePageCrop });
    } catch (error) {
      return pictureFailed("pagePicture", pictureMessage(error, "upload"));
    }
  }
  // With its own page picture, the main one is only cut for cards.
  const shapes: EventImageShape[] = input.pageImageUrl ? ["card"] : ["card", "page"];
  const upload = formFile(formData, "picture");
  if (upload) {
    const problem = uploadProblem(upload);
    if (problem) return pictureFailed("picture", problem);
    try {
      Object.assign(input, await storeEventPicture(stores, upload.name, await bytesOf(upload), shapes));
    } catch (error) {
      return pictureFailed("picture", pictureMessage(error, "upload"));
    }
  } else if (!input.imageUrl && formData.get("removePicture") !== "on" && input.websiteUrl) {
    try {
      Object.assign(input, await pictureFromPage(stores, input.websiteUrl, shapes));
    } catch (error) {
      pictureNote = pictureMessage(error, "fetch");
    }
  }
  // The page's own picture was removed: the page goes back to the main
  // picture, starting from a suggested area.
  if (!input.imagePageCrop && input.imageUrl && !input.pageImageUrl)
    input.imagePageCrop = await suggestCrop(stores, input.imageUrl, "page").catch(() => undefined);

  let id: string;
  let approved = existing?.status === "approved";
  if (eventId && existing) {
    // Fields the form doesn't show are kept as they are.
    const saved = await events.update(eventId, { ...input, category: existing.category, language: existing.language });
    if (!saved) return formFailure(state, { message: "This event no longer exists.", values });
    id = saved.id;
    // Pictures replaced or removed, and the main picture's page copy once the page has its own.
    if (existing.imageUrl !== input.imageUrl)
      await quietly(removePicture(stores, existing.imageUrl, existing), CLEAN_UP);
    if (existing.pageImageUrl && existing.pageImageUrl !== input.pageImageUrl)
      await quietly(removePicture(stores, existing.pageImageUrl, existing), CLEAN_UP);
    else if (!existing.pageImageUrl && input.pageImageUrl && existing.imageUrl === input.imageUrl)
      await quietly(removeCrop(stores, existing.imageUrl, "page", existing.imagePageCrop), CLEAN_UP);
  } else {
    id = (await events.create(input, { source: "backoffice", submitterEmail, sourceUrl })).id;
    if (formData.get("approve") === "on") {
      const decision = { status: "approved" as const, note: "Added by the Bloom team." };
      await events.review(id, decision);
      await logDecision(admin, "event", id, decision);
      approved = true;
    }
  }
  if (approved) refreshSite("events");
  redirect(`${eventPath(id)}?saved=1${pictureNote ? `&nopicture=${encodeURIComponent(pictureNote)}` : ""}`);
}

export interface PictureFetchState {
  error?: string;
  done?: boolean;
}

// Takes (or retakes) the picture from the organiser's page. Answers the button
// in place (no new page); the event page refreshes to show the new picture.
export async function fetchEventPicture(id: string, _state: PictureFetchState): Promise<PictureFetchState> {
  await requireAdmin();
  const { events } = eventServices();
  const event = await events.getById(id);
  if (!event) return { error: "This event no longer exists." };
  if (!event.websiteUrl) return { error: "Add the organiser’s page first (Edit event)." };
  const stores = eventPictureStores();
  try {
    // Only the main picture is replaced; a page picture of its own stays.
    const shapes: EventImageShape[] = event.pageImageUrl ? ["card"] : ["card", "page"];
    await events.update(id, { ...event, ...(await pictureFromPage(stores, event.websiteUrl, shapes)) });
    await quietly(removePicture(stores, event.imageUrl, event), CLEAN_UP);
  } catch (error) {
    if (!(error instanceof PictureError)) console.error("Event picture fetch failed", error);
    return {
      error: error instanceof PictureError ? error.message : "The picture couldn’t be fetched. Try again in a moment.",
    };
  }
  refreshIfPublic(event.status);
  revalidatePath(eventPath(id));
  return { done: true };
}

export interface PictureCropState {
  error?: string;
  saved?: boolean;
}

// The areas the cards and the event page show (each of its own picture),
// chosen on the event page. Bloom cuts new copies; the picture card answers
// in place. Only the boxes that have a picture are sent.
export async function savePictureCrops(
  id: string,
  _state: PictureCropState,
  formData: FormData,
): Promise<PictureCropState> {
  await requireAdmin();
  const read = (name: string) => {
    try {
      const crop: unknown = JSON.parse(String(formData.get(name) ?? ""));
      return isEventImageCrop(crop) ? crop : undefined;
    } catch {
      return undefined;
    }
  };
  const { events } = eventServices();
  const event = await events.getById(id);
  if (!event) return { error: "This event no longer exists." };
  const crops = {
    ...(formData.has("cardCrop") && { imageCardCrop: read("cardCrop") }),
    ...(formData.has("pageCrop") && { imagePageCrop: read("pageCrop") }),
  };
  if (Object.values(crops).some((c) => !c)) return { error: "The crop is off the picture. Move it and try again." };
  if (!Object.keys(crops).length) return { error: "This event has no picture." };
  if ((crops.imageCardCrop && !event.imageUrl) || (crops.imagePageCrop && !(event.pageImageUrl ?? event.imageUrl)))
    return { error: "The picture changed. Reload the page and try again." };
  try {
    await recropEventPicture(eventPictureStores(), event, crops);
  } catch (error) {
    if (!(error instanceof PictureError)) console.error("Event picture crop failed", error);
    return { error: error instanceof PictureError ? error.message : "The crop couldn’t be saved. Try again." };
  }
  await events.update(id, { ...event, ...crops });
  refreshIfPublic(event.status);
  revalidatePath(eventPath(id));
  return { saved: true };
}

// Off the site, record kept. Approving it again puts it back.
export async function removeEvent(id: string, formData: FormData) {
  const admin = await requireAdmin();
  const note = text(formData, "note").slice(0, NOTE_MAX) || undefined;
  const { events } = eventServices();
  const event = await events.getById(id);
  if (!event) notFound();
  // Already off (another tab got there first): nothing to log twice.
  if (event.status === "removed") redirect(`${eventPath(id)}?already=removed`);
  if (!(await events.remove(id, note))) notFound();
  await logDecision(admin, "event", id, { status: "removed", note });
  refreshIfPublic(event.status);
  redirect(`${eventPath(id)}?decided=removed`);
}

export async function deleteEvent(id: string, title: string) {
  await requireAdmin();
  const { events } = eventServices();
  const event = await events.getById(id);
  // Deleted already (another tab): the event page shows it's gone.
  if (!event) notFound();
  await events.delete(id);
  await quietly(removeEventPicture(eventPictureStores(), event), CLEAN_UP);
  refreshIfPublic(event.status);
  redirect(`/events?status=all&deleted=${encodeURIComponent(event.title || title)}`);
}

export async function resolveReport(eventId: string, reportId: string) {
  await requireAdmin();
  await eventServices().eventReports.resolve(reportId);
  revalidatePath(eventPath(eventId));
}

// Tidying up after the change is made; a failure there never undoes it.
const CLEAN_UP = "Picture clean-up failed";

// ---- Picture uploads

const uploadProblem = (file: File) =>
  file.size > EVENT_PICTURE_UPLOAD_MAX_BYTES
    ? "That picture is over 3 MB. Choose a smaller one."
    : !/^image\/(jpeg|png|webp)$/.test(file.type)
      ? "Choose a JPG, PNG or WebP picture."
      : undefined;

const bytesOf = async (file: File) => new Uint8Array(await file.arrayBuffer());

function pictureMessage(error: unknown, doing: "upload" | "fetch") {
  if (error instanceof PictureError) return error.message;
  console.error(`Event picture ${doing} failed`, error);
  return doing === "upload" ? "The picture couldn’t be saved. Try again." : "The picture couldn’t be fetched.";
}
