import { randomUUID } from "node:crypto";
import type { FileStorage, StoredFile } from "@bloom/core";
import { AwsClient } from "aws4fetch";

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  /** Overrides the account endpoint, e.g. an EU-jurisdiction bucket or a local test server. */
  endpoint?: string;
}

// Uploaded files in a private Cloudflare R2 bucket, through its S3 API. Every
// key starts with `prefix` ("ads", "documents"), so one bucket holds them all
// and each kind can be listed or given its own lifecycle rule. The file's name
// and upload time travel as object metadata, so no database row is needed.
export interface R2FilesOptions {
  /** Sent with every stored file, e.g. for a public bucket behind a CDN. */
  cacheControl?: string;
}

export function createR2Files(config: R2Config, prefix: string, options: R2FilesOptions = {}): FileStorage {
  const client = new AwsClient({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: "auto",
  });
  const base = (config.endpoint ?? `https://${config.accountId}.r2.cloudflarestorage.com`).replace(/\/$/, "");
  const url = (key: string) =>
    `${base}/${encodeURIComponent(config.bucket)}/${key.split("/").map(encodeURIComponent).join("/")}`;
  // Only our own keys: nothing outside the prefix can be read or deleted.
  const ours = (key: string) => key.startsWith(`${prefix}/`) && !key.includes("..");

  async function check(response: Response, action: string) {
    if (!response.ok)
      throw new Error(`R2 ${action} failed: ${response.status} ${await response.text().catch(() => "")}`.trim());
  }

  return {
    async put({ key, name, contentType, bytes }) {
      if (key !== undefined && !ours(key)) throw new Error(`R2 key "${key}" is outside "${prefix}/".`);
      const file: StoredFile = {
        key: key ?? `${prefix}/${randomUUID()}`,
        name,
        contentType,
        size: bytes.byteLength,
        uploadedAt: new Date().toISOString(),
      };
      const response = await client.fetch(url(file.key), {
        method: "PUT",
        body: Buffer.from(bytes),
        headers: {
          // R2 refuses uploads without a length (411). Plain Node works it out
          // from the body, but inside Next.js the body is streamed and the
          // length would be missing, so it's always set.
          "Content-Length": String(bytes.byteLength),
          "Content-Type": contentType,
          ...(options.cacheControl && { "Cache-Control": options.cacheControl }),
          "x-amz-meta-name": encodeURIComponent(name),
          "x-amz-meta-uploaded-at": file.uploadedAt,
        },
      });
      await check(response, "upload");
      return file;
    },

    async get(key) {
      if (!ours(key)) return null;
      const response = await client.fetch(url(key));
      if (response.status === 404) return null;
      await check(response, "download");
      const bytes = new Uint8Array(await response.arrayBuffer());
      const name = response.headers.get("x-amz-meta-name");
      return {
        bytes,
        file: {
          key,
          name: name ? decodeURIComponent(name) : key.slice(prefix.length + 1),
          contentType: response.headers.get("content-type") ?? "application/octet-stream",
          size: bytes.byteLength,
          uploadedAt:
            response.headers.get("x-amz-meta-uploaded-at") ??
            new Date(response.headers.get("last-modified") ?? 0).toISOString(),
        },
      };
    },

    async remove(key) {
      if (!ours(key)) return;
      // Deleting a missing object succeeds, so removing twice is fine.
      await check(await client.fetch(url(key), { method: "DELETE" }), "delete");
    },
  };
}

/** R2 settings from the environment, or undefined when they aren't all set. */
export function r2ConfigFromEnv(env: Record<string, string | undefined> = process.env): R2Config | undefined {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_ENDPOINT } = env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) return undefined;
  return {
    accountId: R2_ACCOUNT_ID,
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
    bucket: R2_BUCKET,
    endpoint: R2_ENDPOINT || undefined,
  };
}

/**
 * Files in R2. When R2 isn't configured every call fails with a clear error,
 * but only when a file is actually used, so pages that never touch files
 * (e.g. listing ads) still work.
 */
export function r2FilesFromEnv(prefix: string, env?: Record<string, string | undefined>): FileStorage {
  const config = r2ConfigFromEnv(env);
  if (config) return createR2Files(config, prefix);
  const fail = () =>
    Promise.reject(
      new Error(
        "R2 is not configured: set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET (see .env.example).",
      ),
    );
  return { put: fail, get: fail, remove: fail };
}
