import type { EmailAddress, EmailMessage } from "@bloom/core";
import { TEMPLATE_FILES } from "./templates.generated";

// Turns a template in ../templates into a finished message.
//
// Each email is two files: NAME.html (its <title> is the subject, an optional
// <meta name="preheader"> is the inbox preview, the rest is the body) and
// NAME.txt (the plain-text version). Both are dropped into layout.html /
// layout.txt. Fill-ins are {{name}}: escaped in HTML, as-is in text. A
// fill-in the template uses but isn't given is an error, so a typo can't
// send "{{cdoe}}" to a parent.

/**
 * Every template and what it needs. Adding an email: add NAME.html and
 * NAME.txt to ../templates, a line here, then run the build script.
 */
export interface EmailTemplates {
  "sign-in-code": { code: string; minutes: number };
}

export type TemplateName = keyof EmailTemplates;

// The template files, as strings (see scripts/build.mjs).
const files = (name: TemplateName | "layout") => {
  const html = TEMPLATE_FILES[`${name}.html`];
  const text = TEMPLATE_FILES[`${name}.txt`];
  if (html === undefined || text === undefined)
    throw new Error(`Email template "${name}" needs ${name}.html and ${name}.txt.`);
  return { html, text };
};

/** Filled into every email. */
export interface EmailContext {
  /** bloom.ng, linked from the logo and footer. */
  siteUrl: string;
  /** Where /email/bloom-logo.png is served (the web app's public folder). */
  assetsUrl: string;
  now?: Date;
}

type Values = Record<string, string | number>;

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ESCAPES[c]!);

/** Fills {{name}} (escaped when `html`) and {{{name}}} (never escaped). */
export function fill(template: string, values: Values, { html }: { html: boolean }): string {
  return template.replace(/\{\{(\{?)\s*([a-zA-Z0-9_]+)\s*\}?\}\}/g, (_, raw: string, name: string) => {
    if (!(name in values)) throw new Error(`Email template needs "${name}", which wasn't given.`);
    const value = String(values[name]);
    return html && !raw ? escapeHtml(value) : value;
  });
}

// <title> and the preheader <meta> come out; what's left is the body.
function parts(html: string) {
  const subject = /<title>([\s\S]*?)<\/title>/.exec(html)?.[1]?.trim();
  if (!subject) throw new Error("Email template has no <title> (its subject line).");
  const preheader = /<meta\s+name="preheader"\s+content="([^"]*)"\s*\/?>/.exec(html)?.[1] ?? "";
  const body = html
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta\s+name="preheader"[^>]*>/, "")
    .trim();
  return { subject, preheader, body };
}

export async function renderEmail<K extends TemplateName>(
  name: K,
  values: EmailTemplates[K],
  context: EmailContext,
): Promise<Pick<EmailMessage, "subject" | "html" | "text">> {
  const { html, text } = files(name);
  const { html: layoutHtml, text: layoutText } = files("layout");
  const shared: Values = {
    siteUrl: context.siteUrl.replace(/\/$/, ""),
    assetsUrl: context.assetsUrl.replace(/\/$/, ""),
    year: (context.now ?? new Date()).getUTCFullYear(),
  };
  const own: Values = { ...shared, ...values };
  const { subject: subjectTemplate, preheader, body } = parts(html);
  // The subject is plain text; HTML-escaping it would show "&amp;" in inboxes.
  const subject = fill(subjectTemplate, own, { html: false });
  return {
    subject,
    html: fill(
      layoutHtml,
      {
        ...shared,
        subject,
        preheader: fill(preheader, own, { html: false }),
        content: fill(body, own, { html: true }),
      },
      { html: true },
    ),
    text: fill(layoutText, { ...shared, content: fill(text, own, { html: false }).trim() }, { html: false }),
  };
}

/** A template rendered and addressed, ready for a Mailer. */
export async function buildEmail<K extends TemplateName>(
  to: EmailAddress | EmailAddress[],
  name: K,
  values: EmailTemplates[K],
  context: EmailContext,
): Promise<EmailMessage> {
  return { to: Array.isArray(to) ? to : [to], ...(await renderEmail(name, values, context)) };
}
