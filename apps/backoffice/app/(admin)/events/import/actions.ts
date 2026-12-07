"use server";

import { requireAdmin } from "@/lib/auth";
import { importFile, type ImportState } from "@/lib/event-import-run";
import { pictureFromPage, PictureError } from "@/lib/event-picture";
import { eventPictureStores, eventServices, locations } from "@/services";

// Adds every good row as a pending event, for review like any other. Rows
// already in the back office are skipped, so uploading the same file again
// only adds what's new or fixed.
export async function importEvents(_state: ImportState, formData: FormData): Promise<ImportState> {
  await requireAdmin();
  const { events } = eventServices();
  const stores = eventPictureStores();
  return importFile(
    formData.get("file"),
    events,
    async (page) => {
      try {
        return await pictureFromPage(stores, page);
      } catch (error) {
        if (!(error instanceof PictureError)) console.error("Event picture fetch failed", page, error);
        throw error;
      }
    },
    locations(),
  );
}
