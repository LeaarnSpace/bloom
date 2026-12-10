import { describe, expect, it } from "vitest";
import {
  RISK_STATUSES,
  anonymisedEmail,
  canPublish,
  canSignIn,
  closedAccountMessage,
  deletedEmail,
  isDueForAnonymising,
  isHiddenFromSite,
  keepsEmail,
  parseRetentionDays,
  retentionCutoff,
  selfDeletionReason,
  type RiskStatus,
} from "./account-rules";
import { parseEmail } from "./auth";

const active = (riskStatus: RiskStatus) => ({ riskStatus });
const deactivated = (riskStatus: RiskStatus) => ({ riskStatus, deletedAt: "2026-12-01T00:00:00Z" });

describe("account rules", () => {
  it("lets active CLEAR, UNDER_REVIEW and RESTRICTED accounts sign in, never fraud", () => {
    const signsIn = RISK_STATUSES.filter((r) => canSignIn(active(r)));
    expect(signsIn).toEqual(["CLEAR", "UNDER_REVIEW", "RESTRICTED"]);
  });

  it("never lets a deactivated account sign in, publish or show on the site", () => {
    for (const r of RISK_STATUSES) {
      expect(canSignIn(deactivated(r))).toBe(false);
      expect(canPublish(deactivated(r))).toBe(false);
      expect(isHiddenFromSite(deactivated(r))).toBe(true);
    }
  });

  it("stops RESTRICTED accounts publishing, but keeps them on the site", () => {
    expect(canPublish(active("RESTRICTED"))).toBe(false);
    expect(isHiddenFromSite(active("RESTRICTED"))).toBe(false);
    expect(canPublish(active("UNDER_REVIEW"))).toBe(true);
    expect(canPublish(active("CLEAR"))).toBe(true);
  });

  it("hides active accounts suspected of fraud from the site", () => {
    expect(RISK_STATUSES.filter((r) => isHiddenFromSite(active(r)))).toEqual(["SUSPECTED_FRAUD", "CONFIRMED_FRAUD"]);
  });

  it("keeps the email taken for every risk but CLEAR", () => {
    expect(RISK_STATUSES.filter(keepsEmail)).toEqual(RISK_STATUSES.filter((r) => r !== "CLEAR"));
  });
});

describe("freed and anonymised emails", () => {
  it("renames with the date and 4 characters of the id", () => {
    expect(deletedEmail("ada@example.com", new Date("2026-12-10T23:00:00Z"), "3f9a71c2-8d")).toBe(
      "ada@example.com#deleted-20261210-3f9a",
    );
  });

  it("are never addresses anyone can sign in with", () => {
    expect(parseEmail(deletedEmail("ada@example.com", new Date(), "u5"))).toBeNull();
    expect(parseEmail(anonymisedEmail("u5"))).toBeNull();
    expect(parseEmail("ada@example.com")).toBe("ada@example.com");
  });
});

describe("closedAccountMessage", () => {
  it("names the contact email when there is one", () => {
    expect(closedAccountMessage("info@bloom.ng")).toBe("This account is closed. Contact support at info@bloom.ng.");
    expect(closedAccountMessage()).toMatch(/^This account is closed\./);
  });
});

describe("selfDeletionReason", () => {
  it("adds the comment after the reason", () => {
    expect(selfDeletionReason("Too expensive", "")).toBe("Too expensive");
    expect(selfDeletionReason("Other", "Moving abroad")).toBe("Other: Moving abroad");
  });
});

describe("retention", () => {
  const now = new Date("2026-12-10T12:00:00Z");

  it("parses whole days from 1 to 3650", () => {
    expect(parseRetentionDays("365")).toBe(365);
    expect(parseRetentionDays(" 30 ")).toBe(30);
    for (const raw of ["", "0", "-1", "1.5", "3651", "abc"]) expect(parseRetentionDays(raw)).toBeNull();
  });

  it("is due only for CLEAR accounts deactivated longer ago than the setting, once", () => {
    const old = { riskStatus: "CLEAR" as const, deletedAt: "2026-11-01T00:00:00Z" };
    const after = (days: number) => retentionCutoff(now, days).toISOString();
    expect(isDueForAnonymising(old, after(30))).toBe(true);
    expect(isDueForAnonymising(old, after(60))).toBe(false);
    expect(isDueForAnonymising({ ...old, riskStatus: "CONFIRMED_FRAUD" }, after(30))).toBe(false);
    expect(isDueForAnonymising({ ...old, anonymisedAt: "2026-12-01T00:00:00Z" }, after(30))).toBe(false);
    expect(isDueForAnonymising({ riskStatus: "CLEAR" }, after(30))).toBe(false);
  });
});
