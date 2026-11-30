import type { AgeBand } from "./catalog";
import type { Money } from "./domain";
import type { StoredFile } from "./files";
import type { LocalDate } from "./time";

// Parent enquiries ("chats") and leads, from the provider's side. The parent
// app and real-time delivery come later; both talk to the same port.

// "new": the parent wrote and the provider hasn't replied.
// "awaiting_parent": the provider replied last.
// "trial_agreed": trial details were sent.
// "closed": ended by the provider; reopens if the parent writes again.
// "inactive": parked by the provider without closing.
export type EnquiryStatus = "new" | "awaiting_parent" | "trial_agreed" | "closed" | "inactive";

// What the parent chose to share. Phone numbers stay with Bloom.
export interface EnquiryParent {
  name: string;
  childAgeBand?: AgeBand;
  childAge?: number;
  phoneVerified: boolean;
  area?: string;
}

export interface TrialDetails {
  date: LocalDate;
  // Wall-clock "HH:MM" in the provider's zone.
  startTime: string;
  durationMinutes: number;
  venue: string;
  whatToBring: string;
  // Absent means free. Bloom never takes payment.
  fee?: Money;
}

export type MessageKind = "message" | "trial" | "follow_up";

export interface EnquiryMessage {
  id: string;
  from: "parent" | "provider";
  kind: MessageKind;
  body: string;
  attachment?: StoredFile;
  // UTC instant (ISO 8601 with "Z").
  at: string;
}

export interface Enquiry {
  id: string;
  providerId: string;
  listingId: string;
  parent: EnquiryParent;
  status: EnquiryStatus;
  // Oldest first.
  messages: EnquiryMessage[];
  trial?: TrialDetails;
  // One friendly follow-up per enquiry, so parents are never pressured.
  followUpSentAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Lightweight interest without a conversation (Pro shows who; Free shows a count).
export type LeadIntent = "interested" | "request_info" | "book_trial" | "join_waitlist";

export interface Lead {
  id: string;
  providerId: string;
  listingId: string;
  intent: LeadIntent;
  parent: Omit<EnquiryParent, "phoneVerified"> & { preferredDays?: string };
  at: string;
}

export interface NewMessage {
  body: string;
  kind?: MessageKind;
  attachment?: StoredFile;
}

export type FollowUpResult = { ok: true; enquiry: Enquiry } | { ok: false; reason: "not_found" | "already_sent" };

export interface EnquiryInbox {
  // Newest activity first.
  listByProvider(providerId: string): Promise<Enquiry[]>;
  getById(id: string): Promise<Enquiry | null>;
  // A provider message; moves the enquiry to "awaiting_parent" (or keeps "trial_agreed").
  reply(id: string, message: NewMessage): Promise<Enquiry | null>;
  // Posts the trial details into the chat and moves the enquiry to "trial_agreed".
  agreeTrial(id: string, trial: TrialDetails, body: string): Promise<Enquiry | null>;
  followUp(id: string, body: string): Promise<FollowUpResult>;
  setStatus(id: string, status: "closed" | "inactive"): Promise<Enquiry | null>;
  // Newest first.
  listLeads(providerId: string): Promise<Lead[]>;
  // Account deletion removes the provider's conversations and leads.
  removeByProvider(providerId: string): Promise<void>;
}
