import { describe, expect, it, vi } from "vitest";
import type { EmailMessage, Mailer } from "@bloom/core";
import { emailCodeSender } from "./email";

const context = { siteUrl: "https://bloom.ng", assetsUrl: "https://bloom.ng" };
const ada = { kind: "email" as const, value: "ada@example.com" };

describe("emailCodeSender", () => {
  it("sends straight away when there's no after-response hook", async () => {
    const sent: EmailMessage[] = [];
    await emailCodeSender({ send: async (m) => void sent.push(m) }, context).send(ada, "123456");
    expect(sent[0]?.subject).toBe("123456 is your Bloom login code");
  });

  it("returns before sending, then sends once after the response", async () => {
    const tasks: Array<() => Promise<void>> = [];
    const send = vi.fn(async () => {});
    await emailCodeSender({ send }, context, (task) => void tasks.push(task)).send(ada, "123456");
    expect(send).not.toHaveBeenCalled();
    await tasks[0]!();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("logs a failed send without retrying or writing out the address or code", async () => {
    const tasks: Array<() => Promise<void>> = [];
    const send = vi.fn(async () => {
      throw new Error("Gmail didn't send the email: quota");
    });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await emailCodeSender({ send } as Mailer, context, (task) => void tasks.push(task)).send(ada, "123456");
    await tasks[0]!();
    expect(send).toHaveBeenCalledTimes(1);
    const line = log.mock.calls.flat().join(" ");
    expect(line).toContain("a***@example.com");
    expect(line).not.toContain("ada@");
    expect(line).not.toContain("123456");
    log.mockRestore();
  });

  it("refuses phone numbers", async () => {
    const sender = emailCodeSender({ send: async () => {} }, context);
    await expect(sender.send({ kind: "phone", value: "+2348031234567" }, "123456")).rejects.toThrow(
      /only sent by email/,
    );
  });
});
