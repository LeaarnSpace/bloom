import { createGmailMailer, createLogMailer, createMailpitMailer } from "@bloom/adapters-email";
import { buildEmail, type EmailContext } from "@bloom/emails";
import { parseEmailAddress, SIGN_IN_CODE_MINUTES, type CodeSender, type EmailAddress, type Mailer } from "@bloom/core";

// How email is sent, chosen by EMAIL_TRANSPORT:
//   mailpit  local Mailpit (MAILPIT_URL, default http://localhost:8025)
//   gmail    the Gmail API as one Google account (GMAIL_CLIENT_ID,
//            GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN; see adapters-email gmail.ts)
//   log      print to the server log (the local default)
// EMAIL_FROM is the sender, e.g. "Bloom <no-reply@bloom.ng>"; with gmail it
// must be the account that granted the refresh token, or one of its aliases.
// Deployed with nothing set, sending fails with a clear error rather than
// quietly printing sign-in codes into the logs.

type Env = Record<string, string | undefined>;

const DEFAULT_FROM: EmailAddress = { name: "Bloom", email: "no-reply@bloom.ng" };

// A mailer that can't send, explaining why. Used when settings are missing so
// the apps still start and the mistake shows up on the first email.
const broken = (reason: string): Mailer => ({
  async send() {
    throw new Error(`Email isn't set up: ${reason}`);
  },
});

export function mailerFromEnv(env: Env): Mailer {
  const deployed = !!env.VERCEL_ENV;
  const transport = env.EMAIL_TRANSPORT ?? (deployed ? undefined : "log");
  const from = env.EMAIL_FROM ? parseEmailAddress(env.EMAIL_FROM) : DEFAULT_FROM;
  if (!from) return broken(`EMAIL_FROM "${env.EMAIL_FROM}" isn't an email address.`);

  switch (transport) {
    case "mailpit":
      return createMailpitMailer({ url: env.MAILPIT_URL || "http://localhost:8025", from });
    case "gmail": {
      const missing = ["GMAIL_CLIENT_ID", "GMAIL_CLIENT_SECRET", "GMAIL_REFRESH_TOKEN"].filter((k) => !env[k]);
      if (missing.length) return broken(`set ${missing.join(", ")}.`);
      return createGmailMailer({
        clientId: env.GMAIL_CLIENT_ID!,
        clientSecret: env.GMAIL_CLIENT_SECRET!,
        refreshToken: env.GMAIL_REFRESH_TOKEN!,
        from,
      });
    }
    case "log":
      return deployed ? broken("EMAIL_TRANSPORT=log would print sign-in codes into the logs.") : createLogMailer();
    case undefined:
      return broken("set EMAIL_TRANSPORT (gmail in production).");
    default:
      return broken(`EMAIL_TRANSPORT "${transport}" isn't one of mailpit, gmail, log.`);
  }
}

/** Links and the logo in emails: the public site (PUBLIC_SITE_URL), or EMAIL_ASSETS_URL for images. */
export function emailContextFromEnv(env: Env): EmailContext {
  const siteUrl = env.PUBLIC_SITE_URL || "https://bloom.ng";
  return { siteUrl, assetsUrl: env.EMAIL_ASSETS_URL || siteUrl };
}

/**
 * Runs a task after the response has gone out (Next's `after`), keeping the
 * function alive until it finishes. Without one, tasks run before responding.
 */
export type AfterResponse = (task: () => Promise<void>) => void;

// "ada@example.com" → "a***@example.com": enough to trace a failure in the
// logs without writing out people's addresses.
const masked = (email: string) => email.replace(/^(.).*(@.*)$/, "$1***$2");

/**
 * Sign-in codes as the "sign-in-code" email. Providers sign in by email only.
 *
 * The email is sent after the response, so the "check your email" page doesn't
 * wait on Gmail. There's no retry: a failure is logged, and the person can ask
 * for a new code. (An outbox with retries can come later, when there are
 * emails that matter more than a code someone is waiting for.)
 */
export function emailCodeSender(mailer: Mailer, context: EmailContext, afterResponse?: AfterResponse): CodeSender {
  return {
    async send(to, code) {
      if (to.kind !== "email") throw new Error("Sign-in codes are only sent by email.");
      // Built now, so a broken template still fails the request.
      const message = await buildEmail(
        { email: to.value },
        "sign-in-code",
        { code, minutes: SIGN_IN_CODE_MINUTES },
        context,
      );
      if (!afterResponse) return mailer.send(message);
      afterResponse(async () => {
        try {
          await mailer.send(message);
        } catch (error) {
          console.error(`[email] sign-in code to ${masked(to.value)} wasn't sent:`, (error as Error).message);
        }
      });
    },
  };
}
