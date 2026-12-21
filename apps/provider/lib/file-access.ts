import { listingPictures, providerUploads, type Provider, type StoredFile } from "@bloom/core";
import { services } from "@/services";

/** A file the provider may open, and whether it's a picture (logo or listing picture) rather than a document. */
export interface OwnedFile {
  file: StoredFile;
  picture: boolean;
}

// A provider may open a file only if one of their records points to it.
// Cheapest first: the provider's own files (already loaded, no query), then
// their listings, and their enquiries only when neither has it (attachments
// sent in a chat, such as an old price list).
export async function findOwnFile(provider: Provider, key: string): Promise<OwnedFile | null> {
  const own = providerUploads(provider).find((f) => f.key === key);
  if (own) return { file: own, picture: own === provider.logo };

  for (const l of await services.listings.listByProvider(provider.id)) {
    const picture = listingPictures(l).find((f) => f.key === key);
    if (picture) return { file: picture, picture: true };
    if (l.priceList?.key === key) return { file: l.priceList, picture: false };
  }

  for (const e of await services.enquiries.listByProvider(provider.id)) {
    const attachment = e.messages.find((m) => m.attachment?.key === key)?.attachment;
    if (attachment) return { file: attachment, picture: false };
  }
  return null;
}
