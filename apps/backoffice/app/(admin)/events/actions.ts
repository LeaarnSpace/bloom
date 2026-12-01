"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { parseEventForm } from "@/lib/event-input";
import { failure, formValues, text, type FormState } from "@/lib/form";
import { alreadyDecided, NOTE_MAX, parseDecision } from "@/lib/review";
import { refreshSiteEvents } from "@/lib/site-refresh";
import {
  EVENT_PICTURE_UPLOAD_MAX_BYTES,
  pictureFromPage,
  PictureError,
  recropEventPicture,
  removeEventPicture,
  storeEventPicture,
} from "@/lib/event-picture";
import { isEventImageCrop } from "@bloom/core";
import { eventPictureStores, eventServices } from "@/services";
import { logDecision } from "../_components/decide";

const eventPath = (id: string) => `/events/${encodeURIComponent(id)}`;

export async function reviewEvent(id: string, state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = parseDecision(formData, "organiser");
  if (!parsed.ok) return failure(state, { fieldErrors: { note: parsed.error }, values: formValues(formData) });
  const current = await eventServices().events.getById(id);
  if (!current) return failure(state, { error: "This event no longer exists." });
  const repeat = alreadyDecided(current.status, parsed.decision);
  if (repeat) return failure(state, { error: repeat });
  const saved = await eventServices().events.review(id, parsed.decision);
  if (!saved) return failure(state, { error: "This event no longer exists." });
  await logDecision(admin, "event", id, parsed.decision);
  await refreshSiteEvents();
  redirect(`${eventPath(id)}?decided=${parsed.decision.status}`);
}

// Creates an event (eventId null) or edits one. New events wait in the queue
// unless the admin approves them now; edits keep the current status.
export async function saveEvent(eventId: string | null, state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const values = formValues(formData);
  const parsed = parseEventForm(formData);
  if (!parsed.ok) return failure(state, { error: "Check the highlighted fields.", fieldErrors: parsed.errors, values });
  const { input, submitterEmail, sourceUrl } = parsed.form;
  const { events } = eventServices();
  const existing = eventId ? await events.getById(eventId) : null;
  if (eventId && !existing) return failure(state, { error: "This event no longer exists.", values });

  // The picture: an upload wins; else the current one unless removed; else
  // the organiser page's, when there is a page. Bloom always keeps its own copy.
  const stores = eventPictureStores();
  const upload = formData.get("picture");
  const removing = formData.get("removePicture") === "on";
  let pictureNote: string | undefined;
  // The crops aren't in the form (they're set on the event page): the current
  // picture keeps its own.
  if (existing?.imageUrl && existing.imageUrl === input.imageUrl) {
    input.imageCardCrop = existing.imageCardCrop;
    input.imagePageCrop = existing.imagePageCrop;
  }
  if (removing) Object.assign(input, { imageUrl: undefined, imageCardCrop: undefined, imagePageCrop: undefined });
  if (upload instanceof File && upload.size > 0) {
    const problem =
      upload.size > EVENT_PICTURE_UPLOAD_MAX_BYTES
        ? "That picture is over 3 MB. Choose a smaller one."
        : !/^image\/(jpeg|png|webp)$/.test(upload.type)
          ? "Choose a JPG, PNG or WebP picture."
          : undefined;
    if (problem)
      return failure(state, { error: "Check the highlighted fields.", fieldErrors: { picture: problem }, values });
    try {
      Object.assign(input, await storeEventPicture(stores, upload.name, new Uint8Array(await upload.arrayBuffer())));
    } catch (error) {
      if (!(error instanceof PictureError)) console.error("Event picture upload failed", error);
      const message = error instanceof PictureError ? error.message : "The picture couldn’t be saved. Try again.";
      return failure(state, { error: "Check the highlighted fields.", fieldErrors: { picture: message }, values });
    }
  } else if (!input.imageUrl && !removing && input.websiteUrl) {
    try {
      Object.assign(input, await pictureFromPage(stores, input.websiteUrl));
    } catch (error) {
      if (!(error instanceof PictureError)) console.error("Event picture fetch failed", error);
      pictureNote = error instanceof PictureError ? error.message : "The picture couldn’t be fetched.";
    }
  }

  let id: string;
  if (eventId && existing) {
    // Fields the form doesn't show are kept as they are.
    const saved = await events.update(eventId, { ...input, category: existing.category, language: existing.language });
    if (!saved) return failure(state, { error: "This event no longer exists.", values });
    id = saved.id;
    if (existing.imageUrl !== input.imageUrl) await quietly(removeEventPicture(stores, existing));
  } else {
    id = (await events.create(input, { source: "backoffice", submitterEmail, sourceUrl })).id;
    if (formData.get("approve") === "on") {
      const decision = { status: "approved" as const, note: "Added by the Bloom team." };
      await events.review(id, decision);
      await logDecision(admin, "event", id, decision);
    }
  }
  await refreshSiteEvents();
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
    await events.update(id, { ...event, ...(await pictureFromPage(stores, event.websiteUrl)) });
    await quietly(removeEventPicture(stores, event));
  } catch (error) {
    if (!(error instanceof PictureError)) console.error("Event picture fetch failed", error);
    return {
      error: error instanceof PictureError ? error.message : "The picture couldn’t be fetched. Try again in a moment.",
    };
  }
  await refreshSiteEvents();
  revalidatePath(eventPath(id));
  return { done: true };
}

export interface PictureCropState {
  error?: string;
  saved?: boolean;
}

// The areas of the picture the cards and the event page show, chosen on the
// event page. Bloom cuts new copies; the picture card answers in place.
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
  const imageCardCrop = read("cardCrop");
  const imagePageCrop = read("pageCrop");
  if (!imageCardCrop || !imagePageCrop) return { error: "The crop is off the picture. Move the box and try again." };
  const { events } = eventServices();
  const event = await events.getById(id);
  if (!event?.imageUrl) return { error: event ? "This event has no picture." : "This event no longer exists." };
  try {
    await recropEventPicture(
      eventPictureStores(),
      { ...event, imageUrl: event.imageUrl },
      { imageCardCrop, imagePageCrop },
    );
  } catch (error) {
    if (!(error instanceof PictureError)) console.error("Event picture crop failed", error);
    return { error: error instanceof PictureError ? error.message : "The crop couldn’t be saved. Try again." };
  }
  await events.update(id, { ...event, imageCardCrop, imagePageCrop });
  await refreshSiteEvents();
  revalidatePath(eventPath(id));
  return { saved: true };
}

// Off the site, record kept. Approving it again puts it back.
export async function removeEvent(id: string, formData: FormData) {
  const admin = await requireAdmin();
  const note = text(formData, "note").slice(0, NOTE_MAX) || undefined;
  await eventServices().events.remove(id, note);
  await logDecision(admin, "event", id, { status: "removed", note });
  await refreshSiteEvents();
  redirect(`${eventPath(id)}?decided=removed`);
}

export async function deleteEvent(id: string, title: string) {
  await requireAdmin();
  const { events } = eventServices();
  const event = await events.getById(id);
  await events.delete(id);
  if (event) await quietly(removeEventPicture(eventPictureStores(), event));
  await refreshSiteEvents();
  redirect(`/events?status=all&deleted=${encodeURIComponent(title)}`);
}

export async function resolveReport(eventId: string, reportId: string) {
  await requireAdmin();
  await eventServices().eventReports.resolve(reportId);
  revalidatePath(eventPath(eventId));
}

// Tidying up after the change is made; a failure there never undoes it.
async function quietly(work: Promise<void>) {
  try {
    await work;
  } catch (error) {
    console.error("Picture clean-up failed", error);
  }
}
