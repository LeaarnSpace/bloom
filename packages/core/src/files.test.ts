import { describe, expect, it } from "vitest";
import { detectFileType } from "./files";

const bytes = (...b: (number | string)[]) =>
  new Uint8Array(b.flatMap((x) => (typeof x === "string" ? [...x].map((c) => c.charCodeAt(0)) : [x])));

describe("detectFileType", () => {
  it("knows the accepted types from their first bytes", () => {
    expect(detectFileType(bytes("%PDF-1.7"))).toBe("application/pdf");
    expect(detectFileType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(detectFileType(bytes(0x89, "PNG", 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(detectFileType(bytes("RIFF", 0, 0, 0, 0, "WEBP"))).toBe("image/webp");
  });

  it("doesn't trust the name: a renamed file is unknown", () => {
    expect(detectFileType(bytes("<html><script>"))).toBeUndefined();
    expect(detectFileType(bytes("MZ", 0x90, 0))).toBeUndefined(); // a Windows program
    expect(detectFileType(bytes("RIFF", 0, 0, 0, 0, "WAVE"))).toBeUndefined();
    expect(detectFileType(new Uint8Array())).toBeUndefined();
  });
});
