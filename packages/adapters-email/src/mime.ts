import { randomUUID } from "node:crypto";
import type { EmailAddress, EmailMessage } from "@bloom/core";

// A message as raw MIME (RFC 5322): what the Gmail API, and SMTP, accept.
// Plain text and HTML go as alternatives so each client shows what it can.

// Header values can't contain line breaks: one would let a value add headers.
const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();

// Non-ASCII header text as an RFC 2047 encoded word.
function headerText(value: string): string {
  const clean = oneLine(value);
  return /^[\x20-\x7e]*$/.test(clean) ? clean : `=?UTF-8?B?${Buffer.from(clean, "utf8").toString("base64")}?=`;
}

export function formatAddress({ email, name }: EmailAddress): string {
  const address = oneLine(email);
  if (!name) return address;
  const clean = oneLine(name);
  const display = /^[\x20-\x7e]*$/.test(clean) ? `"${clean.replace(/["\\]/g, "\\$&")}"` : headerText(clean);
  return `${display} <${address}>`;
}

// Base64 in 76-character lines, as MIME requires.
const base64Body = (text: string) => Buffer.from(text, "utf8").toString("base64").replace(/.{76}/g, "$&\r\n");

export function buildMime(message: EmailMessage, from: EmailAddress, now = new Date()): string {
  const boundary = `bloom-${randomUUID()}`;
  const headers = [
    `From: ${formatAddress(from)}`,
    `To: ${message.to.map(formatAddress).join(", ")}`,
    ...(message.replyTo ? [`Reply-To: ${formatAddress(message.replyTo)}`] : []),
    `Subject: ${headerText(message.subject)}`,
    `Date: ${now.toUTCString().replace("GMT", "+0000")}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];
  const part = (type: string, body: string) =>
    [
      `--${boundary}`,
      `Content-Type: ${type}; charset=UTF-8`,
      "Content-Transfer-Encoding: base64",
      "",
      base64Body(body),
    ].join("\r\n");
  return [
    ...headers,
    "",
    part("text/plain", message.text),
    part("text/html", message.html),
    `--${boundary}--`,
    "",
  ].join("\r\n");
}
