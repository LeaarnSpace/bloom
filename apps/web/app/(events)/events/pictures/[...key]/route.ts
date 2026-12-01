import { eventPictureFiles } from "@/events/services";

// An event picture stored by the back office, where there's no public bucket
// (local development). Only the shape of key the back office writes is served.
const KEY = /^events\/[0-9a-f-]{36}\/(w\d+|(card|page)(-\d+){4})\.webp$/;

export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!KEY.test(key)) return new Response("Not found", { status: 404 });
  const found = await eventPictureFiles()
    .get(key)
    .catch(() => null);
  if (!found) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(found.bytes), {
    headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      // A new picture always gets a new key.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
