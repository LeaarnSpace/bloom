import { describe, expect, it } from "vitest";
import { fileResponse } from "./file-response";

const stored = (name: string, contentType: string, bytes = new Uint8Array([1, 2, 3])) => ({
  file: { name, contentType },
  bytes,
});

describe("fileResponse", () => {
  it("404s when the file is missing or has no bytes", () => {
    expect(fileResponse(null).status).toBe(404);
    expect(fileResponse(stored("a.pdf", "application/pdf", new Uint8Array())).status).toBe(404);
  });

  it("opens accepted types inline, never cached", async () => {
    const res = fileResponse(stored("CAC certificate.pdf", "application/pdf"));
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toBe("inline; filename*=UTF-8''CAC%20certificate.pdf");
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  });

  it("downloads anything else as plain bytes", () => {
    const res = fileResponse(stored("page.html", "text/html"));
    expect(res.headers.get("Content-Type")).toBe("application/octet-stream");
    expect(res.headers.get("Content-Disposition")).toMatch(/^attachment;/);
  });
});
