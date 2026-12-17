import { describe, expect, it } from "vitest";
import {
  anonymiseDueAccounts,
  changeRiskStatus,
  deactivateAccount,
  reactivateAccount,
  type Identifier,
  type Services,
} from "@bloom/core";
import { createMemoryServices } from "./index";

// Codes are caught from the sender so tests can sign in.
function setup() {
  const codes = new Map<string, string>();
  const s = createMemoryServices({ sender: { send: async (to, code) => void codes.set(to.value, code) } });
  async function signIn(email: string) {
    const to: Identifier = { kind: "email", value: email };
    await s.auth.requestCode(to);
    return s.auth.verifyCode(to, codes.get(email)!);
  }
  return { s, signIn };
}

async function sessionFor(signIn: ReturnType<typeof setup>["signIn"], email: string) {
  const result = await signIn(email);
  if (!result.ok) throw new Error(`Couldn't sign in as ${email}: ${result.reason}`);
  return result.session.token;
}

const BLUEWAVE = "hello@bluewaveswim.ng";
const staff = "ops@learnspace.com.ng";
const now = new Date("2026-12-10T12:00:00Z");

async function userIdOf(s: Services, email: string) {
  return (await s.accounts.findByEmail(email))!.userId;
}

describe("deactivateAccount", () => {
  it("keeps every record, ends sessions and takes the provider off the site", async () => {
    const { s, signIn } = setup();
    const token = await sessionFor(signIn, BLUEWAVE);
    await s.plans.setSubscription("p1", { plan: "pro", status: "active", setBy: staff, setAt: now.toISOString() });
    const listings = await s.listings.listByProvider("p1");
    const enquiries = await s.enquiries.listByProvider("p1");
    const logo = (await s.providers.getById("p1"))!.logo!;

    await deactivateAccount(
      s,
      { providerId: "p1", userId: await userIdOf(s, BLUEWAVE) },
      { reason: "Too expensive", riskStatus: "CLEAR", by: "self" },
      now,
    );

    expect(await s.auth.getUser(token)).toBeNull();
    expect((await s.providers.getById("p1"))?.deletedAt).toBe(now.toISOString());
    expect(await s.providers.getPublicById("p1")).toBeNull();
    expect(await s.providers.getPublicBySlug("bluewave-swim-school")).toBeNull();
    expect((await s.providers.listByStatus("pending")).map((p) => p.id)).not.toContain("p1");
    expect((await s.providers.listDeactivated()).map((p) => p.id)).toContain("p1");
    expect(await s.listings.listByProvider("p1")).toEqual(listings);
    expect((await s.listings.listByStatus("approved")).some((l) => l.providerId === "p1")).toBe(false);
    expect((await s.listingSearch.search({})).items.some((l) => l.providerId === "p1")).toBe(false);
    expect(await s.enquiries.listByProvider("p1")).toEqual(enquiries);
    expect(await s.files.get(logo.key)).not.toBeNull();
    expect(await s.plans.subscription("p1")).toBeNull();
  });

  it("as CLEAR frees the email, so signing in again starts a new, empty account", async () => {
    const { s, signIn } = setup();
    const oldId = await userIdOf(s, BLUEWAVE);
    await deactivateAccount(s, { providerId: "p1" }, { reason: "Other", riskStatus: "CLEAR", by: "self" }, now);

    const old = (await s.accounts.get(oldId))!;
    expect(old.email).toBe(`${BLUEWAVE}#deleted-20261210-u1`);
    expect(old.originalEmail).toBe(BLUEWAVE);
    expect(old).toMatchObject({ deletedBy: "self", deletionReason: "Other", riskStatus: "CLEAR" });

    const fresh = await s.auth.getUser(await sessionFor(signIn, BLUEWAVE));
    expect(fresh?.id).not.toBe(oldId);
    expect(fresh?.providerId).toBeUndefined();
  });

  it("with a risk keeps the email taken, and signing in with it is refused as closed", async () => {
    const { s, signIn } = setup();
    await deactivateAccount(s, { providerId: "p1" }, { reason: "Fake", riskStatus: "CONFIRMED_FRAUD", by: staff }, now);
    expect((await s.accounts.findByEmail(BLUEWAVE))?.deletedAt).toBeDefined();
    expect(await signIn(BLUEWAVE)).toEqual({ ok: false, reason: "closed" });
  });

  it("writes the deactivation to the risk log", async () => {
    const { s } = setup();
    const id = await userIdOf(s, BLUEWAVE);
    await deactivateAccount(s, { providerId: "p1" }, { reason: "Fake", riskStatus: "SUSPECTED_FRAUD", by: staff }, now);
    const [entry] = await s.accounts.riskLog([id]);
    expect(entry).toMatchObject({ fromStatus: "CLEAR", toStatus: "SUSPECTED_FRAUD", changedBy: staff });
    expect(entry?.note).toContain("Fake");
  });
});

describe("changeRiskStatus", () => {
  it("closes sign-in and hides an active provider for suspected fraud, and back", async () => {
    const { s, signIn } = setup();
    const token = await sessionFor(signIn, "studio@rhythmandkeys.example");
    const result = await changeRiskStatus(s, "p3", { to: "SUSPECTED_FRAUD", note: "Reports", by: staff }, now);
    expect(result).toEqual({ ok: true, emailInUse: undefined });
    expect(await s.auth.getUser(token)).toBeNull();
    expect(await s.providers.getPublicById("p3")).toBeNull();
    expect((await s.listingSearch.search({})).items.some((l) => l.providerId === "p3")).toBe(false);
    // Still in the back office's lists: it's active, just flagged.
    expect((await s.providers.listByStatus("approved")).map((p) => p.id)).toContain("p3");
    expect(await signIn("studio@rhythmandkeys.example")).toEqual({ ok: false, reason: "closed" });

    await changeRiskStatus(s, "p3", { to: "CLEAR", note: "Checked", by: staff }, now);
    expect(await s.providers.getPublicById("p3")).not.toBeNull();
    expect((await signIn("studio@rhythmandkeys.example")).ok).toBe(true);
  });

  it("logs every change with its note", async () => {
    const { s } = setup();
    const id = await userIdOf(s, "studio@rhythmandkeys.example");
    await changeRiskStatus(s, "p3", { to: "UNDER_REVIEW", note: "First", by: staff }, now);
    await changeRiskStatus(s, "p3", { to: "RESTRICTED", note: "Second", by: staff }, new Date(now.getTime() + 1000));
    const log = await s.accounts.riskLog([id]);
    expect(log.map((e) => [e.fromStatus, e.toStatus, e.note])).toEqual([
      ["UNDER_REVIEW", "RESTRICTED", "Second"],
      ["CLEAR", "UNDER_REVIEW", "First"],
    ]);
  });

  it("refuses a change to the status it already has", async () => {
    const { s } = setup();
    expect(await changeRiskStatus(s, "p3", { to: "CLEAR", note: "x", by: staff })).toEqual({
      ok: false,
      reason: "unchanged",
    });
  });

  it("frees the email of a deactivated account moved to CLEAR", async () => {
    const { s, signIn } = setup();
    await deactivateAccount(s, { providerId: "p1" }, { reason: "Fake", riskStatus: "UNDER_REVIEW", by: staff }, now);
    await changeRiskStatus(s, "p1", { to: "CLEAR", note: "Fine after all", by: staff }, now);
    expect((await signIn(BLUEWAVE)).ok).toBe(true);
  });

  it("takes the email back when a freed account gets a risk, or says who uses it now", async () => {
    const { s, signIn } = setup();
    const id = await userIdOf(s, BLUEWAVE);
    await deactivateAccount(s, { providerId: "p1" }, { reason: "Gone", riskStatus: "CLEAR", by: "self" }, now);

    // Nobody took it: it's taken back, so it can't sign up again.
    await changeRiskStatus(s, "p1", { to: "UNDER_REVIEW", note: "Reports", by: staff }, now);
    expect((await s.accounts.get(id))?.email).toBe(BLUEWAVE);
    expect(await signIn(BLUEWAVE)).toEqual({ ok: false, reason: "closed" });

    // Freed again, then a new account signs up with it.
    await changeRiskStatus(s, "p1", { to: "CLEAR", note: "Fine", by: staff }, now);
    const newer = await s.auth.getUser(await sessionFor(signIn, BLUEWAVE));
    const result = await changeRiskStatus(s, "p1", { to: "CONFIRMED_FRAUD", note: "Fraud", by: staff }, now);
    expect(result.ok && result.emailInUse?.userId).toBe(newer?.id);
    expect((await s.accounts.get(id))?.email).not.toBe(BLUEWAVE);
  });
});

describe("reactivateAccount", () => {
  it("brings back the provider and account with the original email", async () => {
    const { s, signIn } = setup();
    await deactivateAccount(s, { providerId: "p3" }, { reason: "Gone", riskStatus: "CLEAR", by: "self" }, now);
    expect(await reactivateAccount(s, "p3", staff, now)).toEqual({ ok: true });
    expect((await s.providers.getById("p3"))?.deletedAt).toBeUndefined();
    expect(await s.providers.getPublicById("p3")).not.toBeNull();
    const user = await s.auth.getUser(await sessionFor(signIn, "studio@rhythmandkeys.example"));
    expect(user?.providerId).toBe("p3");
    const [entry] = await s.accounts.riskLog([user!.id]);
    expect(entry?.note).toBe("Reactivated.");
  });

  it("is refused while a newer account uses the original email", async () => {
    const { s, signIn } = setup();
    await deactivateAccount(s, { providerId: "p3" }, { reason: "Gone", riskStatus: "CLEAR", by: "self" }, now);
    const newer = await s.auth.getUser(await sessionFor(signIn, "studio@rhythmandkeys.example"));
    const result = await reactivateAccount(s, "p3", staff, now);
    expect(result.ok === false && result.reason === "email_taken" && result.holder.userId).toBe(newer?.id);
    expect((await s.providers.getById("p3"))?.deletedAt).toBeDefined();
  });

  it("is refused for a provider that isn't deactivated", async () => {
    const { s } = setup();
    expect(await reactivateAccount(s, "p3", staff)).toEqual({ ok: false, reason: "not_deactivated" });
  });
});

describe("anonymiseDueAccounts", () => {
  it("removes personal details of CLEAR accounts past the retention days, and nothing else", async () => {
    const { s } = setup();
    const id = await userIdOf(s, "studio@rhythmandkeys.example");
    await deactivateAccount(s, { providerId: "p3" }, { reason: "Gone", riskStatus: "CLEAR", by: "self" }, now);
    await deactivateAccount(s, { providerId: "p1" }, { reason: "Fake", riskStatus: "CONFIRMED_FRAUD", by: staff }, now);
    await s.accounts.setRetentionDays(30, staff);

    expect(await anonymiseDueAccounts(s, new Date("2026-12-25T12:00:00Z"))).toBe(1); // only the seed p4 (Nov 20)
    const later = new Date("2027-01-15T12:00:00Z");
    expect(await anonymiseDueAccounts(s, later)).toBe(1); // p3; p1 has a risk, p4 is done

    const account = (await s.accounts.get(id))!;
    expect(account.email).toBe(`#anonymised-${id}`);
    expect(account.originalEmail).toBeUndefined();
    expect(account.anonymisedAt).toBe(later.toISOString());
    const provider = (await s.providers.getById("p3"))!;
    expect(provider).toMatchObject({ name: "Deleted provider", description: "", slug: "deleted-p3" });
    expect(provider.phone).toBeUndefined();
    expect(await s.listings.listByProvider("p3")).toHaveLength(1);
    expect((await s.accounts.findByEmail(BLUEWAVE))?.anonymisedAt).toBeUndefined();
    // The log keeps its notes and says what happened.
    const log = await s.accounts.riskLog([id]);
    expect(log.map((e) => e.note)).toEqual(["Personal details removed after 30 days.", "Deactivated. Gone"]);
    expect(await anonymiseDueAccounts(s, later)).toBe(0);
  });

  it("deletes the provider's uploaded files", async () => {
    const { s } = setup();
    const logo = (await s.providers.getById("p1"))!.logo!;
    await deactivateAccount(s, { providerId: "p1" }, { reason: "Gone", riskStatus: "CLEAR", by: "self" }, now);
    await anonymiseDueAccounts(s, new Date("2028-01-01T00:00:00Z"));
    expect(await s.files.get(logo.key)).toBeNull();
    expect((await s.providers.getById("p1"))?.logo).toBeUndefined();
  });

  it("removes listing files without sending approved listings back for review", async () => {
    const { s } = setup();
    const [first] = await s.listings.listByProvider("p1");
    const { id, providerId: _p, status: _s, createdAt: _c, updatedAt: _u, ...input } = first!;
    const cover = { key: "documents/cover", name: "c.webp", contentType: "image/webp", size: 1, uploadedAt: "" };
    await s.listings.update(id, { ...input, cover });
    const approved = (await s.listings.review(id, { status: "approved", note: "Looks good" }))!;
    await deactivateAccount(s, { providerId: "p1" }, { reason: "Gone", riskStatus: "CLEAR", by: "self" }, now);
    await anonymiseDueAccounts(s, new Date("2028-01-01T00:00:00Z"));
    const after = (await s.listings.getById(id))!;
    expect(after.cover).toBeUndefined();
    expect(after).toMatchObject({ status: "approved", reviewNote: "Looks good", updatedAt: approved.updatedAt });
  });

  it("can't reactivate an anonymised account", async () => {
    const { s } = setup();
    expect(await anonymiseDueAccounts(s, new Date("2028-01-01T00:00:00Z"))).toBe(1); // seed p4
    expect(await reactivateAccount(s, "p4", staff)).toEqual({ ok: false, reason: "anonymised" });
  });
});

describe("seed accounts", () => {
  it("has a freed CLEAR account, a closed fraud account and a RESTRICTED one", async () => {
    const { s, signIn } = setup();
    expect((await signIn("hello@sunnysteps.example")).ok).toBe(true);
    expect(await signIn("bookings@premierkidscamp.example")).toEqual({ ok: false, reason: "closed" });
    const restricted = await s.auth.getUser(await sessionFor(signIn, "restricted@bloom.example"));
    expect(restricted).toMatchObject({ providerId: "p6", riskStatus: "RESTRICTED" });
    expect(await s.providers.getPublicById("p5")).toBeNull();
    expect(await s.providers.getPublicById("p6")).not.toBeNull();
  });
});
