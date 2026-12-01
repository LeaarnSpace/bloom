import { EVENT_STATES, isEventImageCrop, type EventInput } from "./events";

// Checks shared by every way an event comes in (organiser form, back office,
// imports). Returns one message per field that's wrong; empty when it's fine.
// The database enforces the same limits as check constraints.

export const EVENT_AGE_MIN = 0;
export const EVENT_AGE_MAX = 18;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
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
  if (!TIME.test(input.startTime)) e.startTime = "Enter a start time.";
  if (!TIME.test(input.endTime)) e.endTime = "Enter an end time.";
  else if (TIME.test(input.startTime) && input.endTime <= input.startTime) e.endTime = "It has to end after it starts.";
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
    else if (input.area) {
      const state = EVENT_STATES.find((s) => s.name === input.state);
      if (state && !(state.areas as readonly string[]).includes(input.area))
        e.area = `Choose an area in ${input.state}.`;
    }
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
