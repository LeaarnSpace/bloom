import { describe, expect, it, vi } from "vitest";
import type { EmailMessage } from "@bloom/core";
import { createGmailMailer, createLogMailer, createMailpitMailer } from "./index";
import { buildMime, formatAddress } from "./mime";

const message: EmailMessage = {
  to: [{ email: "ada@example.com", name: "Adaeze Okafor" }],
  subject: "482913 is your Bloom code",
  html: "<p>482913</p>",
  text: "Your Bloom code: 482913",
};
const from = { email: "no-reply@bloom.ng", name: "Bloom" };
const ok = (body: unknown = {}) => new Response(JSON.stringify(body), { status: 200 });

describe("MIME", () => {
  it("builds a text + HTML message with safe headers", () => {
    const raw = buildMime({ ...message, subject: "Héllo\r\nBcc: evil@example.com" }, from, new Date(0));
    expect(raw).toContain('From: "Bloom" <no-reply@bloom.ng>');
    expect(raw).toContain('To: "Adaeze Okafor" <ada@example.com>');
    // Line breaks can't sneak in a header; non-ASCII is encoded.
    expect(raw).not.toMatch(/^Bcc:/m);
    expect(raw).toMatch(/^Subject: =\?UTF-8\?B\?/m);
    expect(raw).toContain("Content-Type: multipart/alternative");
    expect(raw).toContain(Buffer.from("<p>482913</p>").toString("base64"));
  });
  it("formats addresses", () => {
    expect(formatAddress({ email: "a@b.ng" })).toBe("a@b.ng");
    expect(formatAddress({ email: "a@b.ng", name: 'Ada "A" O' })).toBe('"Ada \\"A\\" O" <a@b.ng>');
  });
});

describe("Mailpit", () => {
  it("posts the message to the send API", async () => {
    const fetch = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => ok());
    await createMailpitMailer({ url: "http://localhost:8025/", from, fetch }).send(message);
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe("http://localhost:8025/api/v1/send");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      From: { Email: "no-reply@bloom.ng", Name: "Bloom" },
      To: [{ Email: "ada@example.com", Name: "Adaeze Okafor" }],
      Subject: message.subject,
      HTML: message.html,
      Text: message.text,
    });
  });
  it("fails loudly when Mailpit refuses", async () => {
    const fetch = vi.fn(async () => new Response("", { status: 500 }));
    await expect(createMailpitMailer({ url: "http://x", from, fetch }).send(message)).rejects.toThrow(/Mailpit/);
  });
});

describe("Gmail", () => {
  const account = { clientId: "client", clientSecret: "secret", refreshToken: "refresh" };
  const google = () =>
    vi.fn(async (url: string | URL | Request, _init?: RequestInit) =>
      String(url).includes("oauth2") ? ok({ access_token: "tok", expires_in: 3600 }) : ok({ id: "1" }),
    );

  it("swaps the refresh token once, then sends raw MIME as the signed-in account", async () => {
    const fetch = google();
    const mailer = createGmailMailer({ ...account, from, fetch, now: () => 0 });
    await mailer.send(message);
    await mailer.send(message);
    const tokenCalls = fetch.mock.calls.filter(([url]) => String(url).includes("oauth2"));
    expect(tokenCalls).toHaveLength(1);
    expect(Object.fromEntries(new URLSearchParams(String(tokenCalls[0]![1]?.body)))).toEqual({
      grant_type: "refresh_token",
      client_id: "client",
      client_secret: "secret",
      refresh_token: "refresh",
    });
    const send = fetch.mock.calls.find(([url]) => String(url).endsWith("/users/me/messages/send"))!;
    expect((send[1]?.headers as Record<string, string>).Authorization).toBe("Bearer tok");
    const raw = Buffer.from(JSON.parse(String(send[1]?.body)).raw, "base64url").toString();
    expect(raw).toContain('To: "Adaeze Okafor" <ada@example.com>');
    expect(raw).toContain('From: "Bloom" <no-reply@bloom.ng>');
  });

  it("gets a new access token when the old one is about to expire", async () => {
    let clock = 0;
    const fetch = google();
    const mailer = createGmailMailer({ ...account, from, fetch, now: () => clock });
    await mailer.send(message);
    clock = 3_550_000; // under a minute left
    await mailer.send(message);
    expect(fetch.mock.calls.filter(([url]) => String(url).includes("oauth2"))).toHaveLength(2);
  });

  it("says a new refresh token may be needed when Google refuses it", async () => {
    const refused = { error: "invalid_grant", error_description: "Token has been expired or revoked." };
    const fetch = vi.fn(async () => new Response(JSON.stringify(refused), { status: 400 }));
    await expect(createGmailMailer({ ...account, from, fetch }).send(message)).rejects.toThrow(
      /expired or revoked.*GMAIL_REFRESH_TOKEN/,
    );
  });
});

describe("log", () => {
  it("prints the subject and text", async () => {
    const lines: string[] = [];
    await createLogMailer((l) => lines.push(l)).send(message);
    expect(lines[0]).toContain("482913 is your Bloom code");
    expect(lines[0]).toContain("Your Bloom code: 482913");
  });
});
