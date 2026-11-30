import type { BloomEvent, LocalDate } from "@bloom/core";
import { startOfLocalDay } from "@bloom/core";
import { fullAddress } from "./format";

// A minimal iCalendar file (RFC 5545) for one occurrence. Times are written in
// UTC, worked out from the venue's local wall-clock time and time zone.

const stamp = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
const escape = (text: string) => text.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");

function instant(date: LocalDate, time: string, timeZone: string): Date {
  const [h, m] = time.split(":").map(Number) as [number, number];
  // Midnight in the venue's zone, plus the time of day (no daylight saving in Nigeria;
  // elsewhere this is right except on the night the clocks change).
  return new Date(startOfLocalDay(date, timeZone).getTime() + (h * 60 + m) * 60_000);
}

// Lines longer than 75 octets are folded (RFC 5545 §3.1).
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  out.push(rest);
  return out.join("\r\n");
}

export function eventCalendarFile(event: BloomEvent, date: LocalDate, url: string, now = new Date()): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bloom//What's on//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${event.id}-${date}@bloom.ng`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(instant(date, event.startTime, event.timeZone))}`,
    `DTEND:${stamp(instant(date, event.endTime, event.timeZone))}`,
    `SUMMARY:${escape(event.title)}`,
    `DESCRIPTION:${escape(`${event.summary}\n\nBy ${event.organiserName}. ${url}`)}`,
    `LOCATION:${escape(event.online ? "Online" : fullAddress(event))}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
