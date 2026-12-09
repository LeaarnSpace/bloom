// Sending email. Apps never talk to a provider directly: they hand a finished
// message to a Mailer, and the environment decides which one that is (Mailpit
// locally, the Gmail API in production, another provider later). Messages are
// built from the HTML templates in @bloom/emails.

export interface EmailAddress {
  email: string;
  name?: string;
}

export interface EmailMessage {
  to: EmailAddress[];
  subject: string;
  html: string;
  /** Plain-text version, for clients that don't show HTML (and for spam filters). */
  text: string;
  replyTo?: EmailAddress;
}

export interface Mailer {
  send(message: EmailMessage): Promise<void>;
}

/** `Bloom <hello@bloom.ng>` → { name: "Bloom", email: "hello@bloom.ng" }; a bare address works too. */
export function parseEmailAddress(raw: string): EmailAddress | null {
  const value = raw.trim();
  const named = /^(.*?)\s*<([^<>\s]+@[^<>\s]+)>$/.exec(value);
  if (named) {
    const name = named[1]!.trim().replace(/^"(.*)"$/, "$1");
    return name ? { name, email: named[2]! } : { email: named[2]! };
  }
  return /^[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+$/.test(value) ? { email: value } : null;
}
