import { describe, expect, it } from "vitest";
import { adImageUrl, deleteAdImage, storeAdImage, syncAdImage } from "./ad-images";
import type { FileStorage } from "./files";

function store(): FileStorage & { keys: () => string[] } {
  const files = new Map<string, { name: string; contentType: string; bytes: Uint8Array }>();
  return {
    keys: () => [...files.keys()].sort(),
    async put({ key = crypto.randomUUID(), ...upload }) {
      files.set(key, upload);
      return { key, name: upload.name, contentType: upload.contentType, size: 0, uploadedAt: "" };
    },
    async get(key) {
      const f = files.get(key);
      return f ? { file: { key, ...f, size: 0, uploadedAt: "" }, bytes: f.bytes } : null;
    },
    async remove(key) {
      files.delete(key);
    },
  };
}

const image = {
  original: { name: "ad.jpg", contentType: "image/jpeg", bytes: new Uint8Array([1]) },
  variants: { 882: new Uint8Array([2]), 1764: new Uint8Array([3]) },
};

describe("ad pictures", () => {
  it("are public only while approved, and purged when taken down", async () => {
    const files = store();
    const purged: string[] = [];
    const publicFiles = {
      storage: store(),
      baseUrl: "https://media.bloom.ng/",
      purge: async (u: string[]) => void purged.push(...u),
    };
    const services = { files, publicFiles };
    const key = await storeAdImage(files, "ads/a1", image);
    expect(files.keys()).toEqual(["ads/a1/original", "ads/a1/w1764.webp", "ads/a1/w882.webp"]);

    await syncAdImage(services, { status: "pending", imageKey: key });
    expect(publicFiles.storage.keys()).toEqual([]);

    await syncAdImage(services, { status: "approved", imageKey: key });
    expect(publicFiles.storage.keys()).toEqual(["ads/a1/w1764.webp", "ads/a1/w882.webp"]);
    expect(adImageUrl(publicFiles, key, 882)).toBe("https://media.bloom.ng/ads/a1/w882.webp");

    // Paused stays public (it can be resumed; open pages keep the picture).
    await syncAdImage(services, { status: "paused", imageKey: key });
    expect(publicFiles.storage.keys()).toEqual(["ads/a1/w1764.webp", "ads/a1/w882.webp"]);

    await syncAdImage(services, { status: "rejected", imageKey: key });
    expect(publicFiles.storage.keys()).toEqual([]);
    expect(purged.slice(-2)).toEqual([
      "https://media.bloom.ng/ads/a1/w882.webp",
      "https://media.bloom.ng/ads/a1/w1764.webp",
    ]);

    await deleteAdImage(services, key);
    expect(files.keys()).toEqual([]);
  });

  it("stay private when there is no public bucket", async () => {
    const files = store();
    const key = await storeAdImage(files, "ads/a2", image);
    await syncAdImage({ files }, { status: "approved", imageKey: key });
    await deleteAdImage({ files }, key);
    expect(files.keys()).toEqual([]);
  });
});
