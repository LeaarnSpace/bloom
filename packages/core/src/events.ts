import type { AgeBand, Category } from "./catalog";
import type { ReviewDecision } from "./domain";
import { addDays, type LocalDate } from "./time";

export { eventSlug, RESERVED_EVENT_SLUGS, slugify, uniqueSlug } from "./slug";

// "What's on": dated things for children to do (weekly sessions, open days,
// family events), browsed by date at bloom.ng/events. Bloom lists them for
// information only; it takes no bookings or payment.
//
// Events come from organisers (the public form), the back office, and later
// from imports. Whatever the source, an event is "pending" until someone at
// Bloom approves it, and only approved events are ever public.

export const EVENT_TYPES = ["weekly", "open_day", "family", "one_off"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  weekly: "Weekly session",
  open_day: "Open day",
  family: "Family event",
  one_off: "One-off",
};

// Genres parents filter by, in two levels (Figma "Filters", frame 1638:30282).
export const EVENT_GENRES = [
  {
    group: "Watch",
    genres: ["Shows", "Concerts", "Comedy", "Film", "Sports matches"],
  },
  {
    group: "Play & Move",
    genres: ["Picnics", "Parks", "Games", "Arcades", "Sport", "Fitness", "Outdoor activity"],
  },
  {
    group: "Learn & Create",
    genres: ["Workshops", "Classes", "Talks", "Museums", "Art and craft", "Camps"],
  },
  { group: "Eat & Drink", genres: ["Food festivals", "Brunches", "Tastings"] },
  {
    group: "Festivals & Celebrations",
    genres: ["Seasonal events", "Markets", "Fairs", "Holiday events"],
  },
] as const;

export type EventGenre = (typeof EVENT_GENRES)[number]["genres"][number];

export function genreGroup(genre: string): string | undefined {
  return EVENT_GENRES.find((g) => (g.genres as readonly string[]).includes(genre))?.group;
}

// Every state an event can be in (the FCT is stored as "Abuja"). The areas
// within each are kept in the database (see locations.ts).
// Ordered as parents look for them: the biggest cities first, then A–Z.
export const NIGERIAN_STATES = [
  "Lagos",
  "Abuja",
  "Rivers",
  "Oyo",
  "Kano",
  "Ogun",
  "Enugu",
  "Kaduna",
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Gombe",
  "Imo",
  "Jigawa",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Nasarawa",
  "Niger",
  "Ondo",
  "Osun",
  "Plateau",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
] as const;

/** "Abuja (FCT)" for Abuja, the name otherwise. */
export const stateLabel = (state: string) => (state === "Abuja" ? "Abuja (FCT)" : state);

// "daily": every day from startDate to repeatUntil (or only on `days`), for
// holiday funfairs and camps that run for weeks.
export const EVENT_REPEATS = ["none", "weekly", "daily"] as const;
export type EventRepeat = (typeof EVENT_REPEATS)[number];

// "spotlight" pins the event above the main results and marks it.
export const EVENT_TIERS = ["free", "spotlight"] as const;
export type EventTier = (typeof EVENT_TIERS)[number];

export const EVENT_STATUSES = ["pending", "approved", "rejected", "removed"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

// Who put the event in. Imports and scrapes keep the page they came from.
export const EVENT_SOURCES = ["organiser", "backoffice", "import", "scrape"] as const;
export type EventSource = (typeof EVENT_SOURCES)[number];

// "HH:MM", 24-hour, on the venue's clock.
export type LocalTime = string;

// When an event happens is a wall-clock fact about the venue ("Saturdays at
// 9am in Gbagada"), so it is kept as a local date and times plus the zone, not
// as one UTC instant: a weekly event has no single instant. Instants about the
// record itself (createdAt, reviewedAt) are UTC.
export interface EventSchedule {
  /** The first (or only) day it happens. */
  startDate: LocalDate;
  startTime: LocalTime;
  endTime: LocalTime;
  timeZone: string;
  repeats: EventRepeat;
  /** Last day of a repeating event; open-ended when missing (weekly only). */
  repeatUntil?: LocalDate;
  /** A daily event's days of the week (1 = Monday … 7 = Sunday); every day when missing. */
  days?: number[];
}

/** Which days a daily event runs on, as the back office and imports offer them. */
export const EVENT_DAY_SETS = {
  weekdays: [1, 2, 3, 4, 5],
  weekends: [6, 7],
} as const;
export type EventDaySet = keyof typeof EVENT_DAY_SETS;

/**
 * How often an event happens, read from its dates (never typed in), so the
 * pill parents see always matches the schedule.
 */
export const EVENT_FREQUENCIES = ["one_off", "weekly", "weekdays", "weekends", "daily"] as const;
export type EventFrequency = (typeof EVENT_FREQUENCIES)[number];

export const EVENT_FREQUENCY_LABELS: Record<EventFrequency, string> = {
  one_off: "One-off",
  weekly: "Weekly",
  weekdays: "Weekdays",
  weekends: "Weekends",
  daily: "Daily",
};

export function eventFrequency(schedule: Pick<EventSchedule, "repeats" | "days">): EventFrequency {
  if (schedule.repeats === "weekly") return "weekly";
  if (schedule.repeats === "daily") return daySetOf(schedule.days) ?? "daily";
  return "one_off";
}

/** "weekdays" / "weekends" for those day lists, undefined for every day (or anything else). */
export function daySetOf(days: readonly number[] | undefined): EventDaySet | undefined {
  const key = days?.join(",");
  return (Object.keys(EVENT_DAY_SETS) as EventDaySet[]).find((k) => EVENT_DAY_SETS[k].join(",") === key);
}

/**
 * One of an event's prices, e.g. "VIP" ₦15,000 per child or "Family of 4"
 * ₦18,000 per family. Whole naira; 0 is free.
 */
export interface EventPriceTier {
  name: string;
  price: number;
  /** The usual price when Bloom visitors get a discount on this tier. */
  originalPrice?: number;
  /** Who the price covers ("family", "adult", "ticket"…); a child when missing. */
  per?: string;
}

/** An event has one price, or between two and this many tiers. */
export const EVENT_PRICE_TIERS_MAX = 6;
export const EVENT_PRICE_PER_DEFAULT = "child";

export interface EventInput extends EventSchedule {
  title: string;
  organiserName: string;
  type: EventType;
  genre?: EventGenre;
  category?: Category;
  /** One or two sentences for cards. */
  summary: string;
  /** The longer "About this session" text. */
  description?: string;
  online: boolean;
  venueName?: string;
  venueAddress?: string;
  state?: string;
  area?: string;
  ageMin: number;
  ageMax: number;
  /**
   * Naira per child; 0 is free. With tiers, the cheapest tier's price (kept in
   * step by withTierPrices), so sorting and "from" prices need no tier logic.
   */
  price: number;
  /** The usual price when Bloom visitors get a discount (the cheapest tier's, with tiers). */
  originalPrice?: number;
  /** Two or more prices (Regular, VIP, Family…); missing when the event has one price. */
  priceTiers?: EventPriceTier[];
  tier: EventTier;
  slotsLeft?: number;
  language?: string;
  /** e.g. "Drop-off allowed. Coaches stay with the group". */
  attendanceNote?: string;
  whatToBring: string[];
  safetyPoints: string[];
  arrivalNotes?: string;
  notes?: string;
  websiteUrl?: string;
  /** The picture: what cards show, and the event page too unless it has its own. */
  imageUrl?: string;
  /** A separate picture for the event page (e.g. a wide banner); else it shows imageUrl. */
  pageImageUrl?: string;
  /** The part of the picture cards show (chosen in the back office). */
  imageCardCrop?: EventImageCrop;
  /** The part of the event page's picture (pageImageUrl, else imageUrl) the page shows. */
  imagePageCrop?: EventImageCrop;
}

/**
 * An area of an event picture, in thousandths of its width and height from the
 * top left. Its shape matches EVENT_IMAGE_SHAPES, so it fills the box exactly.
 * It may reach past the picture's edges (zoomed out, so all of a square banner
 * shows in the wide box); the site fills that part with a blurred copy.
 */
export interface EventImageCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The two boxes the site shows a picture in, locked on both designs: the card
 * thumbnail, 210 × 208, and the event page cover, 800 × 260. Values are the
 * pixel size of the cropped copy Bloom makes for each: the card's at twice the
 * box (sharp on high-density screens); the cover's 1280 wide, the most the
 * stored picture has, in the cover's exact shape.
 */
export const EVENT_IMAGE_SHAPES = {
  card: { width: 420, height: 416 },
  page: { width: 1280, height: 416 },
} as const;
export type EventImageShape = keyof typeof EVENT_IMAGE_SHAPES;

/** Zoomed out at most this far: an area up to 20 pictures wide or tall. */
export const EVENT_IMAGE_CROP_MAX = 20000;

/** Every crop value is a whole number of thousandths, and the area overlaps the picture. */
export function isEventImageCrop(c: unknown): c is EventImageCrop {
  if (!c || typeof c !== "object") return false;
  const { x, y, width, height } = c as Record<string, unknown>;
  if (![x, y, width, height].every((v) => Number.isInteger(v))) return false;
  const [cx, cy, w, h] = [x, y, width, height] as number[];
  return (
    w! > 0 &&
    h! > 0 &&
    w! <= EVENT_IMAGE_CROP_MAX &&
    h! <= EVENT_IMAGE_CROP_MAX &&
    cx! < 1000 &&
    cy! < 1000 &&
    cx! + w! > 0 &&
    cy! + h! > 0
  );
}

/**
 * Where the cropped copy of a picture Bloom stored lives: next to the picture,
 * named after the crop (so a new crop is a new address and caches never show
 * the old one). Undefined for pictures Bloom didn't store or without a crop.
 */
export function eventCropUrl(imageUrl: string, shape: EventImageShape, crop: EventImageCrop | undefined) {
  if (!crop || !/\/events\/[0-9a-f-]{36}\/w1280\.webp$/.test(imageUrl)) return undefined;
  return imageUrl.replace(/w1280\.webp$/, eventCropFile(shape, crop));
}

/** The picture a box shows and the area of it: the card shows imageUrl; the page its own picture, else that. */
export function eventPicture(
  event: Pick<EventInput, "imageUrl" | "pageImageUrl" | "imageCardCrop" | "imagePageCrop">,
  shape: EventImageShape,
): { url: string; crop?: EventImageCrop } | undefined {
  const url = shape === "page" ? (event.pageImageUrl ?? event.imageUrl) : event.imageUrl;
  return url ? { url, crop: shape === "page" ? event.imagePageCrop : event.imageCardCrop } : undefined;
}

export const eventCropFile = (shape: EventImageShape, { x, y, width, height }: EventImageCrop) =>
  `${shape}-${x}-${y}-${width}-${height}.webp`;

export interface BloomEvent extends EventInput {
  id: string;
  slug: string;
  status: EventStatus;
  reviewNote?: string;
  source: EventSource;
  sourceUrl?: string;
  /** Where to tell the organiser about the decision. Never shown publicly. */
  submitterEmail?: string;
  // UTC instants (ISO 8601 with "Z").
  createdAt: string;
  updatedAt: string;
  reviewedAt?: string;
}

/**
 * What a card, the filters and the in-memory search read of an event: nothing
 * private (the submitter's email, review notes) and none of the page-only text.
 */
export const EVENT_CARD_FIELDS = [
  "id",
  "slug",
  "title",
  "organiserName",
  "summary",
  "type",
  "tier",
  "genre",
  "category",
  "ageMin",
  "ageMax",
  "online",
  "state",
  "area",
  "venueName",
  "venueAddress",
  "price",
  "originalPrice",
  "priceTiers",
  "slotsLeft",
  "imageUrl",
  "imageCardCrop",
  "startDate",
  "startTime",
  "endTime",
  "timeZone",
  "repeats",
  "repeatUntil",
  "days",
] as const satisfies readonly (keyof BloomEvent)[];

export type EventCard = Pick<BloomEvent, (typeof EVENT_CARD_FIELDS)[number]>;

/** The card fields of an event, leaving out the ones it doesn't have (none is undefined). */
export function toEventCard(event: EventCard): EventCard {
  const card: Partial<Record<keyof EventCard, unknown>> = {};
  for (const key of EVENT_CARD_FIELDS) if (event[key] !== undefined) card[key] = event[key];
  return card as EventCard;
}

/**
 * Enough of an event to sort it into current or past (hasEnded) and to count
 * it by status and by the day it was added, without its text.
 */
export type EventOverview = Pick<
  BloomEvent,
  "id" | "status" | "createdAt" | "startDate" | "repeats" | "repeatUntil" | "days"
>;

// One day an event happens on. A weekly event has one per week.
export interface EventOccurrence {
  event: BloomEvent;
  date: LocalDate;
}

export type EventSort = "soonest" | "price_asc" | "price_desc";

export interface EventQuery {
  /** Inclusive range of local dates. */
  from: LocalDate;
  to: LocalDate;
  text?: string;
  /** Events whose age range overlaps any of these bands. */
  ageBands?: AgeBand[];
  genres?: string[];
  categories?: string[];
  types?: EventType[];
  /** ISO weekdays to keep (1 = Monday … 7 = Sunday), e.g. [6, 7] for weekends. */
  weekdays?: number[];
  states?: string[];
  areas?: string[];
  /** Include online events alongside any chosen places. */
  online?: boolean;
  priceMin?: number;
  priceMax?: number;
  tier?: EventTier;
  sort?: EventSort;
  limit?: number;
  offset?: number;
}

export interface EventSearchResult {
  occurrences: EventOccurrence[];
  /** Occurrences matching the query, ignoring limit and offset. */
  total: number;
}

export const REPORT_CONCERNS = ["safety", "wrong_details", "not_happening", "other"] as const;
export type ReportConcern = (typeof REPORT_CONCERNS)[number];

export const REPORT_CONCERN_LABELS: Record<ReportConcern, string> = {
  safety: "Safety concern",
  wrong_details: "Details are wrong",
  not_happening: "Event is not happening",
  other: "Something else",
};

export interface EventReportInput {
  eventId: string;
  concern: ReportConcern;
  details: string;
  /** Personal data; only kept when the reporter gives it. */
  email?: string;
  mayContact: boolean;
}

export interface EventReport extends EventReportInput {
  id: string;
  // UTC instants.
  createdAt: string;
  resolvedAt?: string;
}

// Public reads only ever return approved events.
export interface EventRepository {
  /**
   * Every approved event still happening on or after `from` (one-offs from
   * that day, weekly events not yet ended), for browsing in memory.
   */
  upcoming(from: LocalDate): Promise<BloomEvent[]>;
  /** The same events as upcoming, only their card fields (toEventCard), read without the rest. */
  upcomingCards(from: LocalDate): Promise<EventCard[]>;
  /** Approved event by slug, with its next dates on or after `from`. */
  getBySlug(slug: string, from: LocalDate, dates?: number): Promise<{ event: BloomEvent; dates: LocalDate[] } | null>;
  /** New events start "pending". */
  create(
    input: EventInput,
    origin: {
      source: EventSource;
      sourceUrl?: string;
      submitterEmail?: string;
    },
  ): Promise<BloomEvent>;
  // Back office.
  getById(id: string): Promise<BloomEvent | null>;
  listByStatus(status: EventStatus): Promise<BloomEvent[]>;
  /** listByStatus for several statuses in one read: grouped in the order given, each oldest first. */
  listByStatuses(statuses: readonly EventStatus[]): Promise<BloomEvent[]>;
  /** How many events have each status (every status, past events included). */
  countByStatus(): Promise<Record<EventStatus, number>>;
  /** Every event, any status, as an overview (oldest first). */
  listOverview(): Promise<EventOverview[]>;
  review(id: string, decision: ReviewDecision): Promise<BloomEvent | null>;
  /** Staff edits. The status stays as it is. */
  update(id: string, input: EventInput): Promise<BloomEvent | null>;
  /** Takes an event off the site but keeps the record (status "removed"). */
  remove(id: string, note?: string): Promise<BloomEvent | null>;
  /** Deletes the record and its reports for good. */
  delete(id: string): Promise<void>;
  /** Renames an area on every event in that state using it; returns how many changed. */
  renameArea(state: string, from: string, to: string): Promise<number>;
}

export interface EventReports {
  add(report: EventReportInput): Promise<void>;
  /** Newest first. */
  listForEvent(eventId: string): Promise<EventReport[]>;
  /** Unresolved reports per event id (events with none are left out). */
  openCounts(): Promise<Record<string, number>>;
  resolve(reportId: string): Promise<void>;
}

export interface EventServices {
  events: EventRepository;
  eventReports: EventReports;
}

/** "5–9 years", as shown on cards. */
export function ageRangeLabel(min: number, max: number): string {
  return min === max ? `${min} years` : `${min}–${max} years`;
}

const DAY_MS = 86_400_000;
const dayNumber = (date: LocalDate) => Date.parse(`${date}T00:00:00Z`) / DAY_MS;
/** 1 = Monday … 7 = Sunday. */
export const isoWeekday = (date: LocalDate) => new Date(`${date}T00:00:00Z`).getUTCDay() || 7;

type Repeating = Pick<EventSchedule, "startDate" | "repeats" | "repeatUntil" | "days">;

/**
 * True once an event has no days left on or after `today`: a one-off after its
 * day, a repeating event after its last one. The site only shows events that
 * haven't ended; the records are kept (the back office lists them as "Past").
 */
export function hasEnded(schedule: Repeating, today: LocalDate): boolean {
  return nextOccurrences(schedule, today, 1).length === 0;
}

/** The event's last day, when it has one (repeating events may run on with no end date). */
export function lastDate(
  schedule: Pick<EventSchedule, "startDate" | "repeats" | "repeatUntil">,
): LocalDate | undefined {
  return schedule.repeats === "none" ? schedule.startDate : schedule.repeatUntil;
}

/** The next days an event happens on, starting at `from` (at most `count`). */
export function nextOccurrences(schedule: Repeating, from: LocalDate, count: number): LocalDate[] {
  if (schedule.repeats === "none") return schedule.startDate >= from ? [schedule.startDate] : [];
  const dates: LocalDate[] = [];
  if (schedule.repeats === "daily") {
    for (let d = schedule.startDate > from ? schedule.startDate : from; dates.length < count; d = addDays(d, 1)) {
      if (schedule.repeatUntil && d > schedule.repeatUntil) break;
      if (!schedule.days?.length || schedule.days.includes(isoWeekday(d))) dates.push(d);
      // Never loop for ever on an open-ended event whose days never come up.
      if (!schedule.repeatUntil && dayNumber(d) - dayNumber(from) > 366) break;
    }
    return dates;
  }
  // Weekly: skip whole weeks to the first date on or after `from`.
  const weeksToSkip = Math.max(0, Math.ceil((dayNumber(from) - dayNumber(schedule.startDate)) / 7));
  for (let i = 0; dates.length < count; i++) {
    const date = addDays(schedule.startDate, (weeksToSkip + i) * 7);
    if (schedule.repeatUntil && date > schedule.repeatUntil) break;
    dates.push(date);
  }
  return dates;
}

/** Every day an event happens on from `from` to `to`, inclusive. */
export function datesBetween(schedule: Repeating, from: LocalDate, to: LocalDate): LocalDate[] {
  if (schedule.repeats === "none") {
    return schedule.startDate >= from && schedule.startDate <= to ? [schedule.startDate] : [];
  }
  const last = schedule.repeatUntil && schedule.repeatUntil < to ? schedule.repeatUntil : to;
  const step = schedule.repeats === "daily" ? 1 : 7;
  const dates: LocalDate[] = [];
  for (const date of nextOccurrences(schedule, from, 1)) {
    for (let d = date; d <= last; d = addDays(d, step)) {
      if (step === 7 || !schedule.days?.length || schedule.days.includes(isoWeekday(d))) dates.push(d);
    }
  }
  return dates;
}

/**
 * Keeps `price` and `originalPrice` equal to the cheapest tier's, and drops a
 * tier list that has fewer than two tiers (one tier is just the price). Call
 * on every way in, before checking or saving.
 */
export function withTierPrices<T extends Pick<EventInput, "price" | "originalPrice" | "priceTiers">>(
  input: T,
): T & Pick<EventInput, "originalPrice"> {
  const tiers = input.priceTiers;
  if (!tiers || tiers.length < 2) {
    const only = tiers?.[0];
    const { priceTiers: _dropped, ...rest } = input;
    return (only ? { ...rest, price: only.price, originalPrice: only.originalPrice } : rest) as T;
  }
  const cheapest = tiers.reduce((low, t) => (t.price < low.price ? t : low));
  return { ...input, price: cheapest.price, originalPrice: cheapest.originalPrice };
}

/** Every price the event can be booked at: each tier's, or its one price. */
export function eventPrices(event: Pick<EventInput, "price" | "priceTiers">): number[] {
  return event.priceTiers?.length ? event.priceTiers.map((t) => t.price) : [event.price];
}

/**
 * Reads price tiers out of free text, as organisers and spreadsheets write
 * them: "Basic: ₦4,500 | Regular: ₦18,000 | Family of 5: ₦81,000",
 * "Classic: ₦45,000/day; Crafted: ₦55,000/day", "General: ₦5000, Santa Grotto
 * ₦40,000 per child". Undefined unless every part reads as "name: amount" and
 * there are at least two (anything else is better left as text). Notes in
 * brackets are returned separately so nothing is lost.
 */
export function priceTiersFromText(text: string): { tiers: EventPriceTier[]; notes: string[] } | undefined {
  const notes: string[] = [];
  const bare = text.replace(/\(([^)]*)\)/g, (_, note: string) => {
    if (note.trim()) notes.push(note.trim());
    return "";
  });
  // Split on | ; or new lines, and on a comma that starts a new name (not 40,000).
  const parts = bare
    .split(/\s*[|;\n]\s*|,\s+(?=[^\d\s])/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 2) return undefined;
  const PART =
    /^(.+?)(?:\s*[:\-–]\s*|\s+)(free|[₦#]\s*[\d,]+(?:\.\d+)?\s*k?|[\d,]+(?:\.\d+)?\s*k?)(?:\s*(?:\/|per)\s*([a-z][a-z ]{0,18}?))?\s*$/i;
  const tiers: EventPriceTier[] = [];
  for (const part of parts) {
    const m = PART.exec(part);
    if (!m) return undefined;
    const raw = m[2]!.toLowerCase().replace(/[₦#,\s]/g, "");
    const price = raw === "free" ? 0 : Math.round(parseFloat(raw) * (raw.endsWith("k") ? 1000 : 1));
    if (!Number.isFinite(price)) return undefined;
    const per = m[3]?.trim().toLowerCase();
    tiers.push({ name: m[1]!.trim(), price, ...(per && per !== EVENT_PRICE_PER_DEFAULT && { per }) });
  }
  return { tiers, notes };
}
