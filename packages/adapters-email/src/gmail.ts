import type { EmailAddress, Mailer } from "@bloom/core";
import { buildMime } from "./mime";

// Production: sends through the Gmail API as one Google account (for example
// no-reply@bloom.ng), using an OAuth client and a refresh token that account
// granted once (the "user consent" flow). No Google library: the refresh token
// is swapped for a short-lived access token, reused until just before it
// expires.
//
// One-off setup:
// 1. Google Cloud: enable the Gmail API. On the OAuth consent screen, add the
//    gmail.send scope and set publishing to "In production" (or user type
//    "Internal" on Workspace): in "Testing", Google expires refresh tokens
//    after 7 days and emails stop.
// 2. Get a refresh token with the gmail.send scope, signed in as the sending
//    account (offline access, e.g. through Google's OAuth Playground).
// 3. Set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET and GMAIL_REFRESH_TOKEN.

export interface GmailOptions {
  clientId: string;
  clientSecret: string;
  /** Granted by the sending account; see the setup above. */
  refreshToken: string;
  /** Shown as the sender; must be the consenting account or one of its Gmail aliases. */
  from: EmailAddress;
  fetch?: typeof fetch;
  now?: () => number;
}

export const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

// Google's own error text, without anything secret in it.
async function googleError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string | { message?: string }; error_description?: string };
    if (typeof body.error === "string") return body.error_description ?? body.error;
    return body.error?.message ?? `HTTP ${response.status}`;
  } catch {
    return `HTTP ${response.status}`;
  }
}

export function createGmailMailer(options: GmailOptions): Mailer {
  const { from, fetch: request = fetch, now = Date.now } = options;
  let token: { value: string; expiresAt: number } | undefined;

  async function accessToken(): Promise<string> {
    if (token && token.expiresAt > now() + 60_000) return token.value;
    const response = await request(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: options.clientId,
        client_secret: options.clientSecret,
        refresh_token: options.refreshToken,
      }),
    });
    if (!response.ok) {
      const reason = await googleError(response);
      // invalid_grant: the token was revoked, expired (consent screen left in
      // "Testing") or the account's password changed. Get a new one.
      throw new Error(`Google refused the Gmail sign-in: ${reason}. A new GMAIL_REFRESH_TOKEN may be needed.`);
    }
    const body = (await response.json()) as { access_token: string; expires_in: number };
    token = { value: body.access_token, expiresAt: now() + body.expires_in * 1000 };
    return token.value;
  }

  return {
    async send(message) {
      const response = await request(SEND_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ raw: Buffer.from(buildMime(message, from)).toString("base64url") }),
      });
      if (!response.ok) throw new Error(`Gmail didn't send the email: ${await googleError(response)}`);
    },
  };
}
