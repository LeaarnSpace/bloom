import type { AgeBand, Category } from "./catalog";
import type { ReviewDecision } from "./domain";
import { addDays, type LocalDate } from "./time";

export { slugify } from "./slug";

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

export function isEventGenre(value: string): value is EventGenre {
  return EVENT_GENRES.some((g) => (g.genres as readonly string[]).includes(value));
}

export function genreGroup(genre: string): string | undefined {
  return EVENT_GENRES.find((g) => (g.genres as readonly string[]).includes(genre))?.group;
}

// Where events happen: a state and an area within it. Lagos lists the areas
// parents search by; other states are added as events arrive there.
export const EVENT_STATES = [
  {
    name: "Lagos",
    areas: [
      "Agbado/Oke-Odo",
      "Agboyi-Ketu",
      "Ayobo-Ipaja",
      "Bariga",
      "Egbe-Idimu",
      "Ejigbo",
      "Gbagada",
      "Ikeja",
      "Ikoyi",
      "Lagos Island",
      "Lekki",
      "Ojodu",
      "Surulere",
      "Victoria Island",
      "Yaba",
    ],
  },
  {
    name: "Abuja",
    areas: ["Abuja Municipal (AMAC)", "Bwari", "Gwagwalada", "Kuje", "Kwali", "Abaji"],
  },
] as const;

export type EventStateName = (typeof EVENT_STATES)[number]["name"];

// Every state, for filters that list them all (the FCT is stored as "Abuja").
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

/** The areas Bloom lists for a state (none for most states yet). */
export function areasOf(state: string): readonly string[] {
  return EVENT_STATES.find((s) => s.name === state)?.areas ?? [];
}

export const EVENT_REPEATS = ["none", "weekly"] as const;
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
  /** Last day of a repeating event; open-ended when missing. */
  repeatUntil?: LocalDate;
}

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
  /** Naira per child; 0 is free. */
  price: number;
  /** The usual price when Bloom visitors get a discount. */
  originalPrice?: number;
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
  imageUrl?: string;
}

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

export const ROUNDUP_CHANNELS = ["email", "whatsapp"] as const;
export type RoundupChannel = (typeof ROUNDUP_CHANNELS)[number];

export interface RoundupSignup {
  channel: RoundupChannel;
  /** A normalised email address, or a phone number in E.164. */
  contact: string;
  ageBand?: AgeBand;
  state?: string;
}

// Public reads only ever return approved events.
export interface EventRepository {
  search(query: EventQuery): Promise<EventSearchResult>;
  /**
   * Every approved event still happening on or after `from` (one-offs from
   * that day, weekly events not yet ended), for browsing in memory.
   */
  upcoming(from: LocalDate): Promise<BloomEvent[]>;
  /** The days in the query's range with at least one matching event (for the date picker). */
  datesWithEvents(query: EventQuery): Promise<LocalDate[]>;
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
  review(id: string, decision: ReviewDecision): Promise<BloomEvent | null>;
  /** Staff edits. The status stays as it is. */
  update(id: string, input: EventInput): Promise<BloomEvent | null>;
  /** Takes an event off the site but keeps the record (status "removed"). */
  remove(id: string, note?: string): Promise<BloomEvent | null>;
  /** Deletes the record and its reports for good. */
  delete(id: string): Promise<void>;
}

export interface EventReports {
  add(report: EventReportInput): Promise<void>;
  /** Newest first. */
  listForEvent(eventId: string): Promise<EventReport[]>;
  /** Unresolved reports per event id (events with none are left out). */
  openCounts(): Promise<Record<string, number>>;
  resolve(reportId: string): Promise<void>;
}

// Signing up twice is not an error and must look the same as a new sign-up.
export interface RoundupSubscriptions {
  add(signup: RoundupSignup): Promise<void>;
}

export interface EventServices {
  events: EventRepository;
  eventReports: EventReports;
  roundup: RoundupSubscriptions;
}

/** "5–9 years", as shown on cards. */
export function ageRangeLabel(min: number, max: number): string {
  return min === max ? `${min} years` : `${min}–${max} years`;
}

const DAY_MS = 86_400_000;
const dayNumber = (date: LocalDate) => Date.parse(`${date}T00:00:00Z`) / DAY_MS;

/** The next days an event happens on, starting at `from` (at most `count`). */
export function nextOccurrences(
  schedule: Pick<EventSchedule, "startDate" | "repeats" | "repeatUntil">,
  from: LocalDate,
  count: number,
): LocalDate[] {
  if (schedule.repeats === "none") return schedule.startDate >= from ? [schedule.startDate] : [];
  // Weekly: skip whole weeks to the first date on or after `from`.
  const weeksToSkip = Math.max(0, Math.ceil((dayNumber(from) - dayNumber(schedule.startDate)) / 7));
  const dates: LocalDate[] = [];
  for (let i = 0; dates.length < count; i++) {
    const date = addDays(schedule.startDate, (weeksToSkip + i) * 7);
    if (schedule.repeatUntil && date > schedule.repeatUntil) break;
    dates.push(date);
  }
  return dates;
}

/** Every day an event happens on from `from` to `to`, inclusive. */
export function datesBetween(
  schedule: Pick<EventSchedule, "startDate" | "repeats" | "repeatUntil">,
  from: LocalDate,
  to: LocalDate,
): LocalDate[] {
  if (schedule.repeats === "none") {
    return schedule.startDate >= from && schedule.startDate <= to ? [schedule.startDate] : [];
  }
  const last = schedule.repeatUntil && schedule.repeatUntil < to ? schedule.repeatUntil : to;
  const dates: LocalDate[] = [];
  for (const date of nextOccurrences(schedule, from, 1)) {
    for (let d = date; d <= last; d = addDays(d, 7)) dates.push(d);
  }
  return dates;
}

/** Paths the What's on app uses itself, so no event page can take them. */
export const RESERVED_EVENT_SLUGS: readonly string[] = ["sponsored"];
