// Small field checks shared by the listing, provider and event rules.

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const WEB_ADDRESS = /^https?:\/\/\S+$/;

/** Wall-clock "HH:MM", any minute. */
export const isClockTime = (value: string): boolean => TIME.test(value);

/** A real calendar date written "YYYY-MM-DD". */
export function isDateString(value: string): boolean {
  if (!DATE.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  // Round trip, so 31 February doesn't roll over to March.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** A full web address with its http:// or https:// scheme. */
export const isWebAddress = (value: string): boolean => WEB_ADDRESS.test(value);

export interface LengthLimit {
  min?: number;
  max: number;
}

/** "Enter a title (3–120 characters)." when the text is too short or too long. */
export function lengthProblem(value: string, label: string, { min = 0, max }: LengthLimit): string | undefined {
  if (value.length >= min && value.length <= max) return undefined;
  const range = min ? `${min}–${max.toLocaleString("en")}` : `up to ${max.toLocaleString("en")}`;
  return `Enter ${label} (${range} characters).`;
}
