import type { EmailAddress, Mailer } from "@bloom/core";

// Local development: hands each email to Mailpit (https://mailpit.axllent.org)
// through its HTTP API, so nothing leaves the machine and every email can be
// read at MAILPIT_URL (http://localhost:8025 by default).

export interface MailpitOptions {
  url: string;
  from: EmailAddress;
  fetch?: typeof fetch;
}

const contact = (a: EmailAddress) => ({ Email: a.email, Name: a.name ?? "" });

export function createMailpitMailer({ url, from, fetch: send = fetch }: MailpitOptions): Mailer {
  const endpoint = `${url.replace(/\/$/, "")}/api/v1/send`;
  return {
    async send(message) {
      const response = await send(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          From: contact(from),
          To: message.to.map(contact),
          ...(message.replyTo && { ReplyTo: [contact(message.replyTo)] }),
          Subject: message.subject,
          HTML: message.html,
          Text: message.text,
        }),
      });
      if (!response.ok) throw new Error(`Mailpit refused the email (${response.status}). Is it running at ${url}?`);
    },
  };
}
