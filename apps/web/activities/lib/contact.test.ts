import { describe, expect, it } from "vitest";
import { contactsFor } from "./contact";

const provider = {
  name: "Kite & Compass",
  phone: "+2348055550107",
  publicEmail: "hello@example.com",
  website: "https://www.example.com/kids",
};

describe("contactsFor", () => {
  it("links each way to reach the provider, naming the activity", () => {
    const c = contactsFor(provider, { title: "Chess Club" });
    const chat = new URL(c.whatsapp!);
    expect(chat.origin + chat.pathname).toBe("https://wa.me/2348055550107");
    expect(chat.searchParams.get("text")).toContain("Hello Kite & Compass, I found “Chess Club” on Bloom");
    expect(c.call).toEqual({ href: "tel:+2348055550107", label: "+2348055550107" });
    const mail = new URL(c.email!);
    expect(mail.pathname).toBe("hello@example.com");
    expect(mail.searchParams.get("subject")).toBe("Chess Club");
    expect(c.website).toEqual({ href: "https://www.example.com/kids", label: "example.com" });
  });

  it("prefers the WhatsApp number and the activity's own page", () => {
    const c = contactsFor(
      { ...provider, whatsapp: "+2348055550199" },
      { title: "Chess Club", website: "https://chess.example.com" },
    );
    expect(c.whatsapp).toContain("https://wa.me/2348055550199?");
    expect(c.call?.label).toBe("+2348055550107");
    expect(c.website?.label).toBe("chess.example.com");
  });

  it("leaves out what the provider hasn't given", () => {
    const c = contactsFor({ name: "Kite & Compass" });
    expect(Object.values(c).every((v) => v === undefined)).toBe(true);
  });

  it("drops a website that isn't a web address", () => {
    for (const website of ["javascript:alert(1)", "data:text/html,hi", "not a link"])
      expect(contactsFor({ ...provider, website }).website).toBeUndefined();
    expect(contactsFor(provider, { title: "Chess", website: "JavaScript:alert(1)" }).website).toBeUndefined();
  });
});
