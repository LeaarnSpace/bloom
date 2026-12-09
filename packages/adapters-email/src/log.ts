import type { Mailer } from "@bloom/core";

// Local fallback when no mail server is set up: prints each email's text to
// the server log (sign-in codes included). Never used on Vercel.
export function createLogMailer(log: (line: string) => void = console.log): Mailer {
  return {
    async send(message) {
      const to = message.to.map((a) => a.email).join(", ");
      log(`[email] to ${to}: ${message.subject}\n${message.text}`);
    },
  };
}
