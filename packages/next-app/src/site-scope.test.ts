import { describe, expect, it } from "vitest";
import { scopeBody, scopesFromBody, SITE_SCOPES } from "./site-scope";

describe("site refresh scope", () => {
  it("sends no body without a scope, so the site clears everything", () => {
    expect(scopeBody(undefined)).toBeUndefined();
    expect(scopesFromBody("")).toEqual([...SITE_SCOPES]);
  });

  it("sends one scope or several, each once", () => {
    expect(scopeBody("ads")).toBe('{"scope":["ads"]}');
    expect(scopeBody(["events", "ads", "events"])).toBe('{"scope":["events","ads"]}');
  });

  it("reads back what it sends", () => {
    expect(scopesFromBody(scopeBody("activities")!)).toEqual(["activities"]);
    expect(scopesFromBody(scopeBody(["events", "ads"])!)).toEqual(["events", "ads"]);
    expect(scopesFromBody('{"scope":"events"}')).toEqual(["events"]);
  });

  it("clears everything when the body can't be read or names nothing known", () => {
    expect(scopesFromBody("not json")).toEqual([...SITE_SCOPES]);
    expect(scopesFromBody("null")).toEqual([...SITE_SCOPES]);
    expect(scopesFromBody('{"scope":[]}')).toEqual([...SITE_SCOPES]);
    expect(scopesFromBody('{"scope":["pages"]}')).toEqual([...SITE_SCOPES]);
  });

  it("ignores unknown names next to known ones", () => {
    expect(scopesFromBody('{"scope":["pages","ads"]}')).toEqual(["ads"]);
  });
});
