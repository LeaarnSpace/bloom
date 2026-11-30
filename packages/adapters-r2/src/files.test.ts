import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createR2Files } from "./files";

// A stand-in for R2's S3 API: keeps objects in memory and records each request.
let server: Server;
let endpoint: string;
const objects = new Map<string, { body: Buffer; headers: Record<string, string> }>();
const seen: { method: string; path: string; signed: boolean }[] = [];

beforeAll(async () => {
  server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => {
      const path = decodeURIComponent(req.url ?? "");
      seen.push({ method: req.method!, path, signed: /^AWS4-HMAC-SHA256 /.test(req.headers.authorization ?? "") });
      if (req.method === "PUT") {
        objects.set(path, {
          body: Buffer.concat(chunks),
          headers: {
            "content-type": String(req.headers["content-type"]),
            "x-amz-meta-name": String(req.headers["x-amz-meta-name"]),
            "x-amz-meta-uploaded-at": String(req.headers["x-amz-meta-uploaded-at"]),
            ...(req.headers["cache-control"] && { "cache-control": String(req.headers["cache-control"]) }),
          },
        });
        res.end();
      } else if (req.method === "GET") {
        const found = objects.get(path);
        if (!found) return void res.writeHead(404).end();
        res.writeHead(200, found.headers).end(found.body);
      } else if (req.method === "DELETE") {
        objects.delete(path);
        res.writeHead(204).end();
      }
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

describe("createR2Files", () => {
  const files = () =>
    createR2Files({ accountId: "a", accessKeyId: "k", secretAccessKey: "s", bucket: "bloom", endpoint }, "ads");

  it("stores, reads back and deletes a file under its prefix, with signed requests", async () => {
    const bytes = new Uint8Array([1, 2, 3]);
    const stored = await files().put({ name: "Café ad.png", contentType: "image/png", bytes });
    expect(stored.key).toMatch(/^ads\/[0-9a-f-]{36}$/);
    expect(seen.at(-1)).toMatchObject({ method: "PUT", path: `/bloom/${stored.key}`, signed: true });

    const found = await files().get(stored.key);
    expect(found?.file).toEqual(stored);
    expect([...found!.bytes]).toEqual([1, 2, 3]);

    await files().remove(stored.key);
    expect(await files().get(stored.key)).toBeNull();
  });

  it("never touches keys outside its prefix", async () => {
    const before = seen.length;
    expect(await files().get("documents/x")).toBeNull();
    await files().remove("ads/../documents/x");
    expect(seen.length).toBe(before);
  });

  it("stores at a chosen key with cache headers, but only under its prefix", async () => {
    const pub = createR2Files(
      { accountId: "a", accessKeyId: "k", secretAccessKey: "s", bucket: "public", endpoint },
      "ads",
      { cacheControl: "public, max-age=60" },
    );
    const bytes = new Uint8Array([9]);
    const stored = await pub.put({ key: "ads/x/w882.webp", name: "w882.webp", contentType: "image/webp", bytes });
    expect(stored.key).toBe("ads/x/w882.webp");
    expect(objects.get("/public/ads/x/w882.webp")?.headers["cache-control"]).toBe("public, max-age=60");
    await expect(pub.put({ key: "documents/x", name: "x", contentType: "image/webp", bytes })).rejects.toThrow();
  });
});
