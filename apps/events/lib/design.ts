import { getActiveDesignId } from "@bloom/designs/server";

// Same cookie and rules as the main site, so /events matches the design the
// visitor picked there.
export type EventsDesign = "clean" | "warm";

export async function activeDesign(): Promise<EventsDesign> {
  return (await getActiveDesignId()) === "warm" ? "warm" : "clean";
}
