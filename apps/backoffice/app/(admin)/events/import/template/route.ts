import { requireAdmin } from "@/lib/auth";

// An empty import sheet: the column names and one filled-in example row.
// "Price notes" written as "Name: ₦amount | …" become the event's price tiers.
const CSV = [
  "Title,Organiser,Summary,Description,Type,Genre,Start date,End date,Repeats,Days,Start time,End time,Online,State,Area,Venue,Address,Youngest age,Oldest age,Price,Usual price,Price notes,Website,Image,Organiser email,Spotlight,Notes",
  'Upbeat Fest December Edition,Upbeat Recreation Centre,Upbeat\'s December holiday fest in Lekki Phase 1.,,family,Games,2026-12-12,2027-01-03,daily,,09:00,21:00,no,Lagos,Lekki,Upbeat Recreation Centre,"11 Admiralty Rd, Lekki Phase 1",2,18,4500,,"Basic: ₦4,500 | Santa Grotto: ₦30,000 | Family of 5: ₦81,000",,,,no,Example row: delete before importing',
].join("\r\n");

export async function GET() {
  await requireAdmin();
  return new Response(`﻿${CSV}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="bloom-events-template.csv"',
    },
  });
}
