import { services } from "@/services";
import { getCurrentProvider } from "@/lib/session";
import { ownsFile } from "@/lib/file-access";

// Serves a stored upload to the provider who owns it. Documents are private
// (never shown to parents); public images will be served by the public site.
export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const provider = await getCurrentProvider();
  if (!provider || !(await ownsFile(provider, key))) return new Response("Not found", { status: 404 });
  const stored = await services.files.get(key);
  // Seed files are references without bytes.
  if (!stored || stored.bytes.byteLength === 0) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(stored.bytes), {
    headers: {
      "Content-Type": stored.file.contentType,
      "Content-Disposition": `inline; filename="${stored.file.name.replace(/["\\\r\n]/g, "")}"`,
      // Not kept by the browser: after signing out, someone else on the same
      // computer mustn't be able to open a certificate from the cache.
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
