"use server";

import { revalidatePath } from "next/cache";
import { areaNameProblem, findArea, isNigerianState, stateLabel, tidyAreaName, formText as text } from "@bloom/core";
import { refreshSite } from "@bloom/next-app/site-refresh";
import { requireAdmin } from "@/lib/auth";
import { eventServices, locations, services } from "@/services";

export interface AreaFormState {
  error?: string;
  done?: string;
}

const areasOf = async (state: string) => (await locations().all()).find((l) => l.state === state)?.areas ?? [];

// Lists a state on the page (with no areas yet).
export async function addLocationState(_state: AreaFormState, formData: FormData): Promise<AreaFormState> {
  await requireAdmin();
  const state = text(formData, "state");
  if (!isNigerianState(state)) return { error: "Choose a state." };
  await locations().addState(state);
  revalidatePath("/locations");
  return { done: `${stateLabel(state)} added.` };
}

export async function addArea(state: string, _state: AreaFormState, formData: FormData): Promise<AreaFormState> {
  await requireAdmin();
  if (!isNigerianState(state)) return { error: "Choose a state." };
  const name = text(formData, "area");
  const problem = areaNameProblem(name);
  if (problem) return { error: problem };
  const already = findArea(await areasOf(state), name);
  if (already) return { error: `${already} is already listed.` };
  const saved = await locations().addArea(state, name);
  revalidatePath("/locations");
  return { done: `${saved} added.` };
}

// Renames the area on the list and on every event, provider and listing in the
// state using it, so the website's area filter stays in step.
export async function renameArea(
  state: string,
  from: string,
  _state: AreaFormState,
  formData: FormData,
): Promise<AreaFormState> {
  await requireAdmin();
  const to = tidyAreaName(text(formData, "area"));
  const problem = areaNameProblem(to);
  if (problem) return { error: problem };
  if (to === from) return { done: "No change." };
  const clash = findArea(await areasOf(state), to);
  if (clash && clash.toLowerCase() !== from.toLowerCase())
    return { error: `${clash} is already listed. Remove this one instead.` };
  if (!(await locations().renameArea(state, from, to))) return { error: "This area is no longer listed." };
  const [events, providers, listings] = await Promise.all([
    eventServices().events.renameArea(state, from, to),
    services.providers.renameArea(state, from, to),
    services.listings.renameArea(state, from, to),
  ]);
  const updated = [
    count(events, "event", "events"),
    count(providers, "provider", "providers"),
    count(listings, "listing", "listings"),
  ].filter(Boolean);
  if (updated.length) refreshSite(["events", "activities"]);
  revalidatePath("/locations");
  return { done: updated.length ? `Renamed, and ${listText(updated)} updated.` : "Renamed." };
}

// "1 event", "3 events", or "" for none.
const count = (n: number, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : "");

// "a", "a and b", "a, b and c".
const listText = (parts: string[]) =>
  parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : (parts[0] ?? "");

// Off the list only: events already using the area keep it.
export async function removeArea(state: string, area: string) {
  await requireAdmin();
  await locations().removeArea(state, area);
  revalidatePath("/locations");
}
