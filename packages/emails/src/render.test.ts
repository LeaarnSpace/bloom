import { describe, expect, it } from "vitest";
import { buildEmail, fill, renderEmail } from "./render";

const context = { siteUrl: "https://bloom.ng/", assetsUrl: "https://bloom.ng", now: new Date("2027-01-02T00:00:00Z") };

describe("fill", () => {
  it("escapes {{x}} in HTML, not {{{x}}} or text", () => {
    expect(fill("<b>{{v}}</b>{{{v}}}", { v: "<i>&" }, { html: true })).toBe("<b>&lt;i&gt;&amp;</b><i>&");
    expect(fill("{{v}}", { v: "<i>&" }, { html: false })).toBe("<i>&");
  });
  it("refuses a fill-in it wasn't given", () => {
    expect(() => fill("{{cdoe}}", { code: "1" }, { html: true })).toThrow(/cdoe/);
  });
});

describe("sign-in code email", () => {
  it("has the code in the subject, body and text", async () => {
    const email = await renderEmail("sign-in-code", { code: "482913", minutes: 10 }, context);
    expect(email.subject).toBe("482913 is your Bloom login code");
    expect(email.html).toContain("<title>482913 is your Bloom login code</title>");
    expect(email.html).toMatch(/>\s*482913\s*</);
    expect(email.html).toContain("It works for 10 minutes.");
    expect(email.html).toContain('src="https://bloom.ng/email/bloom-logo.png"');
    expect(email.html).toContain("© 2027 Learn Space Limited");
    // Template comments and the subject/preheader tags stay out of the body.
    expect(email.html).not.toContain("Fill-ins:");
    expect(email.html).not.toMatch(/\{\{|\}\}/);
    expect(email.text).toMatch(/^Your login code: 482913\n/);
    expect(email.text).toContain("https://bloom.ng\n");
    expect(email.text).not.toMatch(/\{\{|\}\}/);
  });

  it("addresses the message", async () => {
    const email = await buildEmail({ email: "ada@example.com" }, "sign-in-code", { code: "1", minutes: 10 }, context);
    expect(email.to).toEqual([{ email: "ada@example.com" }]);
  });
});

describe("generated templates", () => {
  it("match the .html/.txt files (run `pnpm --filter @bloom/emails build` after editing one)", async () => {
    const { readFileSync } = await import("node:fs");
    // @ts-expect-error: plain JS build script, no types
    const { generate } = await import("../scripts/build.mjs");
    const current = readFileSync(new URL("./templates.generated.ts", import.meta.url), "utf8");
    expect(current).toBe(generate());
  });
});
