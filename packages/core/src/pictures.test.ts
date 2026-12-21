import { describe, expect, it } from "vitest";
import type { FileStorage, FileUpload, StoredFile } from "./files";
import { removeUpload, syncListingPictures, syncProviderPictures } from "./pictures";

function bucket() {
  const store = new Map<string, Uint8Array>();
  const storage: FileStorage = {
    async put(u: FileUpload) {
      const key = u.key ?? `documents/${store.size}`;
      store.set(key, u.bytes);
      return { key, name: u.name, contentType: u.contentType, size: u.bytes.byteLength, uploadedAt: "" };
    },
    async get(key) {
      const bytes = store.get(key);
      return bytes ? { file: { key, name: key, contentType: "image/webp", size: 0, uploadedAt: "" }, bytes } : null;
    },
    async remove(key) {
      store.delete(key);
    },
  };
  return { store, storage };
}

async function setup() {
  const priv = bucket();
  const pub = bucket();
  const purged: string[] = [];
  const services = {
    files: priv.storage,
    publicFiles: {
      storage: pub.storage,
      baseUrl: "https://media.example/",
      purge: async (u: string[]) => void purged.push(...u),
    },
  };
  const bytes = new Uint8Array([1]);
  await priv.storage.put({ key: "documents/c", name: "c.webp", contentType: "image/webp", bytes });
  await priv.storage.put({ key: "documents/c/w640.webp", name: "w640.webp", contentType: "image/webp", bytes });
  await priv.storage.put({ key: "documents/c/w1280.webp", name: "w1280.webp", contentType: "image/webp", bytes });
  const cover: StoredFile = {
    key: "documents/c",
    name: "c.webp",
    contentType: "image/webp",
    size: 1,
    uploadedAt: "",
    sizes: [640, 1280],
  };
  return { priv: priv.store, pub: pub.store, purged, services, cover };
}

describe("provider pictures", () => {
  it("copies a cover's sizes (never the full file) to the public bucket only while approved and live", async () => {
    const { pub, services, cover } = await setup();
    await syncListingPictures(services, { status: "pending", cover });
    expect([...pub.keys()]).toEqual([]);
    await syncListingPictures(services, { status: "approved", cover });
    expect([...pub.keys()].sort()).toEqual(["documents/c/w1280.webp", "documents/c/w640.webp"]);
    await syncListingPictures(services, { status: "approved", pausedAt: "2026-01-01T00:00:00Z", cover });
    expect([...pub.keys()]).toEqual([]);
  });

  it("publishes and withdraws a listing's other photos together with its cover", async () => {
    const { priv, pub, services, cover } = await setup();
    const bytes = new Uint8Array([1]);
    priv.set("documents/k/w145.webp", bytes);
    priv.set("documents/k/w290.webp", bytes);
    const photos: StoredFile[] = [{ ...cover, key: "documents/k", sizes: [145, 290] }];
    await syncListingPictures(services, { status: "approved", cover, photos });
    expect([...pub.keys()].sort()).toEqual([
      "documents/c/w1280.webp",
      "documents/c/w640.webp",
      "documents/k/w145.webp",
      "documents/k/w290.webp",
    ]);
    await syncListingPictures(services, { status: "pending", cover, photos });
    expect([...pub.keys()]).toEqual([]);
  });

  it("takes a logo down and clears the cache when the provider is no longer approved", async () => {
    const { pub, purged, services, cover: logo } = await setup();
    await syncProviderPictures(services, { status: "approved", logo });
    await syncProviderPictures(services, { status: "rejected", logo });
    expect(pub.size).toBe(0);
    expect(purged).toContain("https://media.example/documents/c/w640.webp");
  });

  it("never publishes for a provider hidden from the site, and takes the pictures down", async () => {
    const { pub, services, cover } = await setup();
    const hidden = new Set<string>();
    const withProviders = {
      ...services,
      providers: { getPublicById: async (id: string) => (hidden.has(id) ? null : ({ id } as never)) },
    };
    await syncProviderPictures(withProviders, { id: "p1", status: "approved", logo: cover });
    await syncListingPictures(withProviders, { providerId: "p1", status: "approved", cover });
    expect(pub.size).toBe(2);

    // Approving again (provider or listing) while hidden unpublishes instead.
    hidden.add("p1");
    await syncProviderPictures(withProviders, { id: "p1", status: "approved", logo: cover });
    expect(pub.size).toBe(0);
    await syncListingPictures(withProviders, { providerId: "p1", status: "approved", cover });
    expect(pub.size).toBe(0);
  });

  it("removes an upload everywhere", async () => {
    const { priv, pub, services, cover } = await setup();
    await syncListingPictures(services, { status: "approved", cover });
    await removeUpload(services, cover);
    expect(priv.size).toBe(0);
    expect(pub.size).toBe(0);
  });
});
