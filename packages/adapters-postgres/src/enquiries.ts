import { randomUUID } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import type { Enquiry, EnquiryInbox, EnquiryMessage, Lead, NewMessage } from "@bloom/core";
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

  function providerMessage({ body, kind = "message", attachment }: NewMessage): EnquiryMessage {
    return { id: randomUUID(), from: "provider", kind, body, attachment, at: new Date().toISOString() };
  }

  const post = (e: Enquiry, message: EnquiryMessage, status: Enquiry["status"]): Enquiry => ({
    ...e,
    status,
    messages: [...e.messages, message],
    updatedAt: message.at,
  });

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
      return change(id, (e) =>
        post(e, providerMessage(message), e.status === "trial_agreed" ? "trial_agreed" : "awaiting_parent"),
      );
    },
    agreeTrial(id, trial, body) {
      return change(id, (e) => ({ ...post(e, providerMessage({ body, kind: "trial" }), "trial_agreed"), trial }));
    },
    async followUp(id, body) {
      let alreadySent = false;
      const enquiry = await change(id, (e) => {
        if (e.followUpSentAt) {
          alreadySent = true;
          return null;
        }
        const message = providerMessage({ body, kind: "follow_up" });
        return { ...post(e, message, "awaiting_parent"), followUpSentAt: message.at };
      });
      if (alreadySent) return { ok: false, reason: "already_sent" };
      return enquiry ? { ok: true, enquiry } : { ok: false, reason: "not_found" };
    },
    setStatus(id, status) {
      return change(id, (e) => ({ ...e, status, updatedAt: new Date().toISOString() }));
    },
    async listLeads(providerId) {
      return (await db.select().from(leads).where(eq(leads.providerId, providerId)).orderBy(desc(leads.at))).map(
        toLead,
      );
    },
    async removeByProvider(providerId) {
      await db.delete(enquiries).where(eq(enquiries.providerId, providerId));
      await db.delete(leads).where(eq(leads.providerId, providerId));
    },
  };
}
