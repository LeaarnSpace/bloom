// Pastel backgrounds behind event pictures, as drawn on the cards. Chosen
// from the event id, so an event keeps its colour everywhere.
/** Behind Bloom's own share pictures (a category, a period): the last pastel, a soft blue. */
export const BLOOM_PASTEL = "#d1e0f7";

const PASTELS = ["#c4f2c8", "#faeeae", "#b4dcf1", "#e4c2da", "#d1c6f9", BLOOM_PASTEL];

export function pastelFor(id: string): string {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return PASTELS[Math.abs(hash) % PASTELS.length]!;
}
