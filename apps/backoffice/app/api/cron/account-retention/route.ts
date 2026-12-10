import { timingSafeEqual } from "node:crypto";
import { anonymiseDueAccounts } from "@bloom/core";
import { services } from "@/services";

// Daily clean-up of deleted accounts' personal details (core
// anonymiseDueAccounts), run by Vercel Cron (vercel.json). Vercel sends
// "Authorization: Bearer <CRON_SECRET>"; anything else is refused, and so is
// every call while CRON_SECRET is unset. Staff can run it from Providers →
// Deactivated.
function authorised(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const sent = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return sent.length === expected.length && timingSafeEqual(sent, expected);
}

export async function GET(request: Request) {
  if (!authorised(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const anonymised = await anonymiseDueAccounts(services);
  return Response.json({ anonymised });
}
