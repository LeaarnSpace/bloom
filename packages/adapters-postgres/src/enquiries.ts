import { randomUUID } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import {
  enquiryFollowedUp,
  enquiryReplied,
  enquiryStatusSet,
  enquiryTrialAgreed,
  providerMessage,
  type Enquiry,
  type EnquiryInbox,
  type Lead,
  type NewMessage,
} from "@bloom/core";
import type { Database } from "./client";
import { enquiries, leads } from "./schema";

type Row = typeof enquiries.$inferSelect;

const toEnquiry = (r: Row): Enquiry => ({
  ...(r.data as Enquiry),
  id: r.id,
  providerId: r.providerId,
  listingId: r.listingId,
  status: r.status as Enquiry["status"],
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
});

function columns(e: Enquiry) {
  const { id: _i, providerId: _p, listingId: _l, status: _s, createdAt: _c, updatedAt: _u, ...rest } = e;
  return {
    status: e.status,
    updatedAt: new Date(e.updatedAt),
    data: JSON.parse(JSON.stringify(rest)) as Record<string, unknown>,
  };
}

/** Columns for a new row (used by the seed too). */
export const enquiryRow = (e: Enquiry) => ({
  id: e.id,
  providerId: e.providerId,
  listingId: e.listingId,
  createdAt: new Date(e.createdAt),
  ...columns(e),
});

export const leadRow = (l: Lead) => {
  const { id, providerId, listingId, at, ...rest } = l;
  return { id, providerId, listingId, at: new Date(at), data: JSON.parse(JSON.stringify(rest)) };
};

const toLead = (r: typeof leads.$inferSelect): Lead => ({
  ...(r.data as Lead),
  id: r.id,
  providerId: r.providerId,
  listingId: r.listingId,
  at: r.at.toISOString(),
});

export function createPostgresEnquiries(db: Database): EnquiryInbox {
  // Read, change and write back inside one transaction with the row locked, so
  // two replies at once can't overwrite each other's messages.
  function change(id: string, fn: (e: Enquiry) => Enquiry | null): Promise<Enquiry | null> {
    return db.transaction(async (tx) => {
      const [row] = await tx.select().from(enquiries).where(eq(enquiries.id, id)).for("update");
      if (!row) return null;
      const next = fn(toEnquiry(row));
      if (next) await tx.update(enquiries).set(columns(next)).where(eq(enquiries.id, id));
      return next;
    });
  }

  // A provider message stamped now.
  const newMessage = (message: NewMessage) => providerMessage(randomUUID(), message, new Date().toISOString());

  return {
    async listByProvider(providerId) {
      const rows = await db
        .select()
        .from(enquiries)
        .where(eq(enquiries.providerId, providerId))
        .orderBy(desc(enquiries.updatedAt));
      return rows.map(toEnquiry);
    },
    async getById(id) {
      const [row] = await db.select().from(enquiries).where(eq(enquiries.id, id));
      return row ? toEnquiry(row) : null;
    },
    reply(id, message) {
      return change(id, (e) => enquiryReplied(e, newMessage(message)));
    },
    agreeTrial(id, trial, body) {
      return change(id, (e) => enquiryTrialAgreed(e, trial, newMessage({ body, kind: "trial" })));
    },
    async followUp(id, body) {
      let alreadySent = false;
      const enquiry = await change(id, (e) => {
        const next = enquiryFollowedUp(e, newMessage({ body, kind: "follow_up" }));
        alreadySent = !next;
        return next;
      });
      if (alreadySent) return { ok: false, reason: "already_sent" };
      return enquiry ? { ok: true, enquiry } : { ok: false, reason: "not_found" };
    },
    setStatus(id, status) {
      return change(id, (e) => enquiryStatusSet(e, status, new Date().toISOString()));
    },
    async listLeads(providerId) {
      return (await db.select().from(leads).where(eq(leads.providerId, providerId)).orderBy(desc(leads.at))).map(
        toLead,
      );
    },
  };
}
