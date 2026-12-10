import { fileResponse } from "@bloom/media/file-response";
import { requireAdmin } from "@/lib/auth";
import { services } from "@/services";

// Serves an uploaded document (CAC certificate, safety policy, qualification)
// to admins only. Files are never public URLs.
export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  await requireAdmin();
  const key = (await params).key.map(decodeURIComponent).join("/");
  return fileResponse(await services.files.get(key));
}
