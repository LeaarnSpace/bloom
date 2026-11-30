import type { Provider, StoredFile } from "@bloom/core";
import { services } from "@/services";

// A provider may open a file only if one of their records points to it.
export async function ownsFile(provider: Provider, key: string): Promise<boolean> {
  const own: (StoredFile | undefined)[] = [
    provider.logo,
    provider.safetyPolicy,
    provider.cac?.certificate,
    ...(provider.qualifications ?? []).map((q) => q.file),
  ];
  if (own.some((f) => f?.key === key)) return true;
  const listings = await services.listings.listByProvider(provider.id);
  if (listings.some((l) => l.cover?.key === key || l.priceList?.key === key)) return true;
  const enquiries = await services.enquiries.listByProvider(provider.id);
  return enquiries.some((e) => e.messages.some((m) => m.attachment?.key === key));
}
