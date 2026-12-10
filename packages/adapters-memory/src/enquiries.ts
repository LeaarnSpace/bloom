import { randomUUID } from "node:crypto";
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

export function createMemoryEnquiries(seed: { enquiries: Enquiry[]; leads: Lead[] }): EnquiryInbox {
  const enquiries = [...seed.enquiries];
  const leads = [...seed.leads];

  function replace(id: string, change: (e: Enquiry) => Enquiry): Enquiry | null {
    const i = enquiries.findIndex((e) => e.id === id);
    if (i === -1) return null;
    enquiries[i] = change(enquiries[i]!);
    return enquiries[i]!;
  }

  // A provider message stamped now.
  const newMessage = (message: NewMessage) => providerMessage(randomUUID(), message, new Date().toISOString());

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
      return replace(id, (e) => enquiryReplied(e, newMessage(message)));
    },

    async agreeTrial(id, trial, body) {
      return replace(id, (e) => enquiryTrialAgreed(e, trial, newMessage({ body, kind: "trial" })));
    },

    async followUp(id, body) {
      const current = enquiries.find((e) => e.id === id);
      if (!current) return { ok: false, reason: "not_found" };
      const enquiry = enquiryFollowedUp(current, newMessage({ body, kind: "follow_up" }));
      if (!enquiry) return { ok: false, reason: "already_sent" };
      replace(id, () => enquiry);
      return { ok: true, enquiry };
    },

    async setStatus(id, status) {
      return replace(id, (e) => enquiryStatusSet(e, status, new Date().toISOString()));
    },

    async listLeads(providerId) {
      return leads.filter((l) => l.providerId === providerId).sort((a, b) => b.at.localeCompare(a.at));
    },
  };
}
