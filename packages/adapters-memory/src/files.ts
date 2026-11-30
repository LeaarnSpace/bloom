import { randomUUID } from "node:crypto";
import type { FileStorage, StoredFile } from "@bloom/core";

// Keeps uploads in process memory. Fine for development and demos; a real
// adapter (e.g. Cloudflare R2) stores the bytes and returns the same StoredFile.
export function createMemoryFiles(seed: StoredFile[] = []): FileStorage {
  // Seed files are references only (no bytes), as if uploaded earlier.
  const files = new Map<string, { file: StoredFile; bytes: Uint8Array }>(
    seed.map((file) => [file.key, { file, bytes: new Uint8Array() }]),
  );

  return {
    async put({ key, name, contentType, bytes }) {
      const file: StoredFile = {
        key: key ?? randomUUID(),
        name,
        contentType,
        size: bytes.byteLength,
        uploadedAt: new Date().toISOString(),
      };
      files.set(file.key, { file, bytes });
      return file;
    },
    async get(key) {
      return files.get(key) ?? null;
    },
    async remove(key) {
      files.delete(key);
    },
  };
}
