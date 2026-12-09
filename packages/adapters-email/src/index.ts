// Mailers (core email.ts): one per way of sending. Adding a provider (e.g.
// Resend) means a new file here with the same Mailer shape and one more case
// in @bloom/services mailerFromEnv; nothing else changes.
export { createGmailMailer, GMAIL_SEND_SCOPE, type GmailOptions } from "./gmail";
export { createLogMailer } from "./log";
export { createMailpitMailer, type MailpitOptions } from "./mailpit";
export { buildMime, formatAddress } from "./mime";
