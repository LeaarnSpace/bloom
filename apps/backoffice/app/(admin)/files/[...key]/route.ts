import { requireAdmin } from "@/lib/auth";
import { services } from "@/services";

// Serves an uploaded document (CAC certificate, safety policy, qualification)
// to admins only. Files are never public URLs.
const INLINE_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  await requireAdmin();
  const key = (await params).key.map(decodeURIComponent).join("/");
  const found = await services.files.get(key);
  if (!found) return new Response("Not found", { status: 404 });

  const { file, bytes } = found;
  const inline = INLINE_TYPES.has(file.contentType);
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": inline ? file.contentType : "application/octet-stream",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
