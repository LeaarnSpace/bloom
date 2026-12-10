import { EVENT_PRICE_TIERS_MAX, isEventImageCrop, type EventInput, type EventPriceTier } from "./events";
import { isClockTime } from "./field-rules";
import { areaNameProblem, isNigerianState } from "./locations";

// Checks shared by every way an event comes in (organiser form, back office,
// imports). Returns one message per field that's wrong; empty when it's fine.
// The database enforces the same limits as check constraints.

export const EVENT_AGE_MIN = 0;
export const EVENT_AGE_MAX = 18;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export type EventInputErrors = Partial<Record<keyof EventInput, string>>;

export function eventInputErrors(input: EventInput): EventInputErrors {
  const e: EventInputErrors = {};
  if (!input.title.trim()) e.title = "Add a title.";
  else if (input.title.length > 120) e.title = "Keep the title under 120 characters.";
  if (!input.organiserName.trim()) e.organiserName = "Add who runs it.";
  if (!input.summary.trim()) e.summary = "Add a one or two sentence summary.";
  else if (input.summary.length > 300) e.summary = "Keep the summary under 300 characters.";

  if (!DATE.test(input.startDate)) e.startDate = "Choose the date.";
  if (!isClockTime(input.startTime)) e.startTime = "Enter a start time.";
  if (!isClockTime(input.endTime)) e.endTime = "Enter an end time.";
  else if (isClockTime(input.startTime) && input.endTime <= input.startTime)
    e.endTime = "It has to end after it starts.";
  if (input.repeats === "daily" && !input.repeatUntil) e.repeatUntil = "Add the last day.";
  else if (input.repeats !== "none" && input.repeatUntil) {
    if (!DATE.test(input.repeatUntil)) e.repeatUntil = "Choose the last date.";
    else if (input.repeatUntil < input.startDate) e.repeatUntil = "The last date can’t be before the first.";
  }
  if (input.days && (!input.days.length || input.days.some((d) => !Number.isInteger(d) || d < 1 || d > 7)))
    e.days = "Choose the days it runs.";

  if (!input.online) {
    if (!input.venueAddress?.trim()) e.venueAddress = "Add the address, or mark it as online.";
    if (!input.state) e.state = "Choose the state.";
    else if (!isNigerianState(input.state)) e.state = "Choose a state from the list.";
    // Any area: new ones join the state's list when the event is saved.
    if (input.area && areaNameProblem(input.area)) e.area = areaNameProblem(input.area);
  }

  const whole = (n: number) => Number.isInteger(n);
  if (!whole(input.ageMin) || input.ageMin < EVENT_AGE_MIN || input.ageMin > EVENT_AGE_MAX)
    e.ageMin = `Enter an age from ${EVENT_AGE_MIN} to ${EVENT_AGE_MAX}.`;
  if (!whole(input.ageMax) || input.ageMax < EVENT_AGE_MIN || input.ageMax > EVENT_AGE_MAX)
    e.ageMax = `Enter an age from ${EVENT_AGE_MIN} to ${EVENT_AGE_MAX}.`;
  else if (!e.ageMin && input.ageMax < input.ageMin) e.ageMax = "The oldest age can’t be below the youngest.";

  if (!whole(input.price) || input.price < 0) e.price = "Enter the price in naira, or 0 for free.";
  if (input.originalPrice !== undefined && (!whole(input.originalPrice) || input.originalPrice <= input.price))
    e.originalPrice = "The usual price has to be more than the price.";
  if (input.priceTiers) {
    const problem = tiersProblem(input.priceTiers, input.price);
    if (problem) e.priceTiers = problem;
  }
  if (input.slotsLeft !== undefined && (!whole(input.slotsLeft) || input.slotsLeft < 0))
    e.slotsLeft = "Enter a whole number.";

  for (const key of ["imageCardCrop", "imagePageCrop"] as const) {
    const crop = input[key];
    if (crop !== undefined && !isEventImageCrop(crop)) e.imageUrl = "The picture’s crop is off the picture.";
  }
  for (const key of ["websiteUrl", "imageUrl"] as const) {
    const url = input[key];
    if (url && !/^https:\/\/\S+$/.test(url)) e[key] = "Use a full https:// link.";
  }
  return e;
}

// What's wrong with a tier list, if anything (one message for the whole list).
function tiersProblem(tiers: EventPriceTier[], price: number): string | undefined {
  const whole = (n: number) => Number.isInteger(n);
  const names = tiers.map((t) => t.name.trim().toLowerCase());
  if (tiers.length < 2) return "Add at least two prices, or use one price.";
  if (tiers.length > EVENT_PRICE_TIERS_MAX) return `Keep it to ${EVENT_PRICE_TIERS_MAX} prices.`;
  if (names.some((n) => !n)) return "Give each price a name, e.g. Regular or VIP.";
  if (names.some((n) => n.length > 40)) return "Keep each price’s name under 40 characters.";
  if (new Set(names).size < names.length) return "Give each price a different name.";
  if (tiers.some((t) => !whole(t.price) || t.price < 0)) return "Enter each price in naira, or 0 for free.";
  if (tiers.some((t) => t.originalPrice !== undefined && (!whole(t.originalPrice) || t.originalPrice <= t.price)))
    return "A usual price has to be more than its price.";
  if (tiers.some((t) => t.per !== undefined && (!t.per.trim() || t.per.length > 20)))
    return "Keep “per” short, e.g. child, family or adult.";
  // withTierPrices keeps these in step; a mismatch means it wasn't called.
  if (Math.min(...tiers.map((t) => t.price)) !== price) return "The price has to be the cheapest tier’s.";
  return undefined;
}
