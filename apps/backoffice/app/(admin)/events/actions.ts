"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { parseEventForm } from "@/lib/event-input";
import { failure, formValues, text, type FormState } from "@/lib/form";
import { NOTE_MAX, parseDecision } from "@/lib/review";
import { refreshSiteEvents } from "@/lib/site-refresh";
import { eventServices } from "@/services";
import { logDecision } from "../_components/decide";

const eventPath = (id: string) => `/events/${encodeURIComponent(id)}`;

export async function reviewEvent(id: string, state: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = parseDecision(formData, "organiser");
  if (!parsed.ok) return failure(state, { fieldErrors: { note: parsed.error }, values: formValues(formData) });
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

  let id: string;
  if (eventId) {
    const existing = await events.getById(eventId);
    if (!existing) return failure(state, { error: "This event no longer exists.", values });
    // Fields the form doesn't show are kept as they are.
    const saved = await events.update(eventId, { ...input, category: existing.category, language: existing.language });
    if (!saved) return failure(state, { error: "This event no longer exists.", values });
    id = saved.id;
  } else {
    id = (await events.create(input, { source: "backoffice", submitterEmail, sourceUrl })).id;
    if (formData.get("approve") === "on") {
      const decision = { status: "approved" as const, note: "Added by the Bloom team." };
      await events.review(id, decision);
      await logDecision(admin, "event", id, decision);
    }
  }
  await refreshSiteEvents();
  redirect(`${eventPath(id)}?saved=1`);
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
  await eventServices().events.delete(id);
  await refreshSiteEvents();
  redirect(`/events?status=all&deleted=${encodeURIComponent(title)}`);
}

export async function resolveReport(eventId: string, reportId: string) {
  await requireAdmin();
  await eventServices().eventReports.resolve(reportId);
  revalidatePath(eventPath(eventId));
}
