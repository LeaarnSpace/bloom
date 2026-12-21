import { platformToday } from "@bloom/core";
import { loadActivities } from "@/activities/lib/catalogue";
import { services } from "@/services";

// Covers, photos and logos where there's no public bucket (local development).
// The store also holds private documents, so only pictures that an activity on
// the site is showing right now are served.
export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  const shown = (await loadActivities(platformToday())).some((a) =>
    [a.picture, a.provider.logo].some((p) =>
      p?.srcSet?.split(", ").some((s) => s.split(" ")[0] === `/pictures/${key}`),
    ),
  );
  const original = key.replace(/\/w\d+\.webp$/, "");
  const photo =
    !shown &&
    (await services.listingSearch.search({ pageSize: 10_000 })).items.some((l) =>
      l.photos?.some((p) => p.key === original),
    );
  const found = shown || photo ? await services.files.get(key).catch(() => null) : null;
  if (!found) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(found.bytes), {
    headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
