import { describe, expect, it } from "vitest";
import { createMemoryWaitlist } from "./waitlist";

describe("memory waitlist", () => {
  it("keeps the first sign-up to each list and accepts repeats silently", async () => {
    const list = createMemoryWaitlist();
    const first = {
      email: "ada@example.ng",
      list: "loop",
      designId: "clean",
      createdAt: "2026-11-11T10:00:00.000Z",
    } as const;
    await list.add(first);
    await expect(
      list.add({ ...first, designId: "warm", createdAt: "2026-11-12T10:00:00.000Z" }),
    ).resolves.toBeUndefined();
    await list.add({ ...first, list: "roundup" });
    expect(list.all()).toEqual([first, { ...first, list: "roundup" }]);
  });
});
