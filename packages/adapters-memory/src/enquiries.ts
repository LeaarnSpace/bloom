import { randomUUID } from "node:crypto";
import type { Enquiry, EnquiryInbox, EnquiryMessage, Lead, NewMessage } from "@bloom/core";

export function createMemoryEnquiries(seed: { enquiries: Enquiry[]; leads: Lead[] }): EnquiryInbox {
  const enquiries = [...seed.enquiries];
  const leads = [...seed.leads];

  function replace(id: string, change: (e: Enquiry) => Enquiry): Enquiry | null {
    const i = enquiries.findIndex((e) => e.id === id);
    if (i === -1) return null;
    enquiries[i] = change(enquiries[i]!);
    return enquiries[i]!;
  }

  function providerMessage({ body, kind = "message", attachment }: NewMessage): EnquiryMessage {
    return { id: randomUUID(), from: "provider", kind, body, attachment, at: new Date().toISOString() };
  }

  function post(e: Enquiry, message: EnquiryMessage, status: Enquiry["status"]): Enquiry {
    return { ...e, status, messages: [...e.messages, message], updatedAt: message.at };
  }

  return {
    async listByProvider(providerId) {
      return enquiries
        .filter((e) => e.providerId === providerId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },

    async getById(id) {
      return enquiries.find((e) => e.id === id) ?? null;
    },

    async reply(id, message) {
      return replace(id, (e) =>
        post(e, providerMessage(message), e.status === "trial_agreed" ? "trial_agreed" : "awaiting_parent"),
      );
    },

    async agreeTrial(id, trial, body) {
      return replace(id, (e) => ({ ...post(e, providerMessage({ body, kind: "trial" }), "trial_agreed"), trial }));
    },

    async followUp(id, body) {
      const current = enquiries.find((e) => e.id === id);
      if (!current) return { ok: false, reason: "not_found" };
      if (current.followUpSentAt) return { ok: false, reason: "already_sent" };
      const message = providerMessage({ body, kind: "follow_up" });
      const enquiry = replace(id, (e) => ({ ...post(e, message, "awaiting_parent"), followUpSentAt: message.at }))!;
      return { ok: true, enquiry };
    },

    async setStatus(id, status) {
      return replace(id, (e) => ({ ...e, status, updatedAt: new Date().toISOString() }));
    },

    async listLeads(providerId) {
      return leads.filter((l) => l.providerId === providerId).sort((a, b) => b.at.localeCompare(a.at));
    },

    async removeByProvider(providerId) {
      for (const list of [enquiries, leads] as { providerId: string }[][]) {
        for (let i = list.length - 1; i >= 0; i--) if (list[i]!.providerId === providerId) list.splice(i, 1);
      }
    },
  };
}
