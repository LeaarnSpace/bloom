import {
  EVENT_GENRES,
  EVENT_REPEATS,
  EVENT_STATES,
  EVENT_TYPE_LABELS,
  EVENT_TYPES,
  priceTiersFromText,
  type BloomEvent,
} from "@bloom/core";
import { parseEventForm, type EventForm } from "./event-input";
import type { Sheet } from "./sheet";

// Turns spreadsheet rows (the format in "Bloom events spreadsheet format") into
// events. Each row becomes the same fields the Add event form sends and goes
// through the same checks, so an imported event is held to the same rules.
// Cells are read leniently where the meaning is clear: Excel dates and times,
// "5:00 PM", "₦4,500", "Free", "FCT", any capitalisation of a listed word.

interface Column {
  header: string;
  /** Other headers accepted for it. */
  also?: string[];
  /** The Add event form field it fills. */
  field: string;
  read?: (cell: string) => string;
  required?: boolean;
}

const lower = (s: string) => s.trim().toLowerCase();
const key = (s: string) => lower(s).replace(/[^a-z0-9]/g, "");

const pick = (allowed: readonly string[]) => (cell: string) => allowed.find((a) => lower(a) === lower(cell)) ?? cell;
const yes = (cell: string) => (["yes", "y", "true", "1"].includes(lower(cell)) ? "on" : "");

const GENRES = EVENT_GENRES.flatMap((g) => g.genres as readonly string[]);
const AREAS = EVENT_STATES.flatMap((s) => s.areas as readonly string[]);

function type(cell: string): string {
  const k = key(cell);
  return (
    EVENT_TYPES.find((t) => key(t) === k || key(EVENT_TYPE_LABELS[t]) === k) ?? (k === "oneoff" ? "one_off" : cell)
  );
}

function state(cell: string): string {
  if (["fct", "abujafct", "federalcapitalterritory"].includes(key(cell))) return "Abuja";
  return pick(EVENT_STATES.map((s) => s.name))(cell);
}

function days(cell: string): string {
  const k = key(cell);
  if (!k || k === "everyday" || k === "daily" || k === "all") return "";
  if (["monfri", "mondayfriday", "weekdays", "weekdaysonly"].includes(k)) return "weekdays";
  if (["satsun", "saturdaysunday", "weekends", "weekendsonly"].includes(k)) return "weekends";
  return "?";
}

// Excel counts days from 30 Dec 1899; a date cell saved as a number reads as that count.
const EXCEL_EPOCH = Date.UTC(1899, 11, 30);

function date(cell: string): string {
  const c = cell.trim();
  if (/^\d{5}(\.\d+)?$/.test(c))
    return new Date(EXCEL_EPOCH + Math.floor(Number(c)) * 86_400_000).toISOString().slice(0, 10);
  const compact = c.replace(/\s+/g, "");
  return /^\d{4}-\d{2}-\d{2}/.test(compact) ? compact.slice(0, 10) : c;
}

const pad = (n: number) => String(n).padStart(2, "0");

function time(cell: string): string {
  const c = lower(cell);
  // A time cell saved as a fraction of a day: 0.5833… is 14:00.
  if (/^0?\.\d+$|^0$/.test(c)) {
    const minutes = Math.round(Number(c) * 24 * 60);
    return `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;
  }
  const m = c.match(/^(\d{1,2})(?:[:.](\d{2}))?(?::\d{2})?\s*(am|pm|a\.m\.|p\.m\.)?$/);
  if (!m) return cell;
  let hours = Number(m[1]);
  const half = m[3]?.[0];
  if (!half && m[2] === undefined) return cell;
  if (half === "p" && hours < 12) hours += 12;
  if (half === "a" && hours === 12) hours = 0;
  return `${pad(hours)}:${m[2] ?? "00"}`;
}

function price(cell: string): string {
  const c = lower(cell);
  if (c === "free" || c === "free entry") return "0";
  return c.replace(/^from\s+/, "").replace(/[#₦,\s]|ngn|naira/g, "");
}

const COLUMNS: Column[] = [
  { header: "Title", field: "title", required: true },
  { header: "Organiser", also: ["Organizer"], field: "organiserName", required: true },
  { header: "Summary", field: "summary", required: true },
  { header: "Description", field: "description" },
  { header: "Type", field: "type", read: type, required: true },
  { header: "Genre", field: "genre", read: pick(GENRES) },
  { header: "Start date", also: ["Date", "First date"], field: "startDate", read: date, required: true },
  { header: "End date", also: ["Repeat until", "Last date", "Last day"], field: "repeatUntil", read: date },
  { header: "Repeats", field: "repeats", read: (c) => lower(c) || "none" },
  { header: "Days", field: "days", read: days },
  { header: "Start time", also: ["Starts"], field: "startTime", read: time, required: true },
  { header: "End time", also: ["Ends"], field: "endTime", read: time, required: true },
  { header: "Online", field: "online", read: yes },
  { header: "State", field: "state", read: state },
  { header: "Area", field: "area", read: pick(AREAS) },
  { header: "Venue", also: ["Venue name"], field: "venueName" },
  { header: "Address", also: ["Venue address"], field: "venueAddress" },
  { header: "Youngest age", also: ["Min age"], field: "ageMin", required: true },
  { header: "Oldest age", also: ["Max age"], field: "ageMax", required: true },
  { header: "Price", field: "price", read: price, required: true },
  { header: "Usual price", also: ["Original price"], field: "originalPrice", read: price },
  { header: "Price notes", field: "priceNotes" },
  { header: "Website", also: ["Event link"], field: "websiteUrl" },
  { header: "Image", also: ["Image URL"], field: "imageUrl" },
  { header: "Organiser email", also: ["Organizer email"], field: "submitterEmail" },
  { header: "Spotlight", field: "tier", read: (c) => (yes(c) ? "spotlight" : "free") },
  { header: "Slots left", field: "slotsLeft" },
  { header: "Source link", also: ["Source URL"], field: "sourceUrl" },
  { header: "Notes", field: "notes" },
];

const LABELS: Record<string, string> = {
  ...Object.fromEntries(COLUMNS.map((c) => [c.field, c.header])),
  priceTiers: "Price notes",
};

export interface ImportRow {
  /** The spreadsheet's row number, as Excel shows it. */
  row: number;
  title: string;
}

export interface ImportReport {
  added: (ImportRow & { id: string; picture?: boolean; pictureNote?: string })[];
  /** Already in the back office (any status), or earlier in the same file. */
  duplicates: ImportRow[];
  problems: (ImportRow & { errors: string[] })[];
}

export type ParsedSheet =
  { ok: false; error: string } | { ok: true; rows: (ImportRow & ({ form: EventForm } | { errors: string[] }))[] };

export function parseEventSheet(sheet: Sheet): ParsedSheet {
  const headerIndex = sheet.findIndex((r) => r.some((c) => c.trim()));
  if (headerIndex < 0) return { ok: false, error: "The sheet is empty." };
  const headers = (sheet[headerIndex] ?? []).map(key);
  const at = new Map<string, number>();
  for (const column of COLUMNS) {
    const i = headers.findIndex((h) => [column.header, ...(column.also ?? [])].some((name) => key(name) === h));
    if (i >= 0) at.set(column.field, i);
  }
  const missing = COLUMNS.filter((c) => c.required && !at.has(c.field)).map((c) => c.header);
  if (missing.length) {
    return { ok: false, error: `Row ${headerIndex + 1} needs these column names: ${missing.join(", ")}.` };
  }

  const rows: Extract<ParsedSheet, { ok: true }>["rows"] = [];
  sheet.forEach((cells, i) => {
    if (i <= headerIndex || !cells.some((c) => c.trim())) return;
    const form = new FormData();
    const values: Record<string, string> = {};
    for (const column of COLUMNS) {
      const index = at.get(column.field);
      const cell = index === undefined ? "" : (cells[index] ?? "").trim();
      values[column.field] = column.read ? column.read(cell) : cell;
    }
    // Price notes written as tiers ("Regular: ₦5,000 | VIP: ₦15,000") become
    // the event's prices; anything else is for parents, so it goes under the
    // description, as do notes in brackets ("10% off full block").
    const tiers = values.priceNotes ? priceTiersFromText(values.priceNotes) : undefined;
    const leftover = tiers ? tiers.notes.join("; ") : values.priceNotes;
    const priceNotes = leftover ? `Prices: ${leftover}` : "";
    values.description = [values.description, priceNotes].filter(Boolean).join("\n\n");
    for (const [name, value] of Object.entries(values)) if (name !== "priceNotes" && value) form.set(name, value);
    if (tiers) {
      form.set("tiered", "on");
      form.set(
        "priceTiers",
        JSON.stringify(
          tiers.tiers.map((t) => ({ name: t.name, price: String(t.price), originalPrice: "", per: t.per ?? "" })),
        ),
      );
    }

    const row = i + 1;
    const title = values.title || "(no title)";
    const errors: string[] = [];
    if (!(EVENT_REPEATS as readonly string[]).includes(values.repeats ?? ""))
      errors.push("Repeats: write none, weekly or daily.");
    if (values.days === "?") errors.push("Days: write Mon–Fri, Sat–Sun, or leave it empty for every day.");
    if (values.repeats !== "daily" && values.days && values.days !== "?")
      errors.push("Days: only for events that repeat daily.");
    const parsed = parseEventForm(form);
    if (!parsed.ok) {
      for (const [field, message] of Object.entries(parsed.errors))
        errors.push(`${LABELS[field] ?? field}: ${message}`);
    }
    rows.push(parsed.ok && !errors.length ? { row, title, form: parsed.form } : { row, title, errors });
  });
  return { ok: true, rows };
}

/** Same title, first day and place: the same event, whatever its status. */
export const sameEventKey = (e: Pick<BloomEvent, "title" | "startDate" | "venueName" | "online">) =>
  [key(e.title), e.startDate, e.online ? "online" : key(e.venueName ?? "")].join("|");
