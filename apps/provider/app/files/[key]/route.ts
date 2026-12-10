import { fileResponse } from "@bloom/media/file-response";
import { services } from "@/services";
import { getCurrentProvider } from "@/lib/session";
import { ownsFile } from "@/lib/file-access";

// Serves a stored upload to the provider who owns it. Documents are private
// (never shown to parents); public images will be served by the public site.
export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const provider = await getCurrentProvider();
  if (!provider || !(await ownsFile(provider, key))) return new Response("Not found", { status: 404 });
  return fileResponse(await services.files.get(key));
}
