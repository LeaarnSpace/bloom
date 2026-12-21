// "start": butter track, knob left, wide eyes. "end": blue-grey track, knob right, grin.
export type ToggleSide = "start" | "end";

/** Where each design keeps the knob, as on the main site: warm left, clean right. */
export const toggleSide = (designId: string): ToggleSide => (designId === "warm" ? "start" : "end");
