import { EVENT_STATUSES, findArea, type EventInput, type EventRepository, type Locations } from "@bloom/core";
import { parseEventSheet, sameEventKey, type ImportReport } from "./event-import";
import { readSheet, SheetError } from "./sheet";

// Kept out of the "use server" file: every export there can be called from the
// browser, and this one doesn't check who is signed in (the action does).

export interface ImportState {
  error?: string;
  fileName?: string;
  report?: ImportReport;
}

// Server actions take bodies up to 4 MB (next.config.ts); a sheet of events is far smaller.
const MAX_BYTES = 3 * 1024 * 1024;

/** The import itself, given where events are kept. Never throws: every failure comes back as `error`. */
// Pages fetched at once when looking for pictures.
const PICTURE_FETCHES = 4;

/**
 * `findPicture` (optional) takes an event's website and returns Bloom's copy of
 * its picture (address and suggested crops), or throws with the reason there isn't one.
 */
export async function importFile(
  file: FormDataEntryValue | null,
  events: Pick<EventRepository, "listByStatus" | "create">,
  findPicture?: (pageUrl: string) => Promise<Pick<EventInput, "imageUrl" | "imageCardCrop" | "imagePageCrop">>,
  /** Areas are matched to each state's list, and new ones added to it. */
  locations?: Pick<Locations, "all" | "addArea">,
): Promise<ImportState> {
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a spreadsheet to upload first." };
  const fileName = file.name;
  if (file.size > MAX_BYTES) return { fileName, error: "That file is over 3 MB. Split it into smaller sheets." };

  try {
    const parsed = parseEventSheet(readSheet(fileName, Buffer.from(await file.arrayBuffer())));
    if (!parsed.ok) return { fileName, error: parsed.error };

    const existing = (await Promise.all(EVENT_STATUSES.map((st) => events.listByStatus(st)))).flat();
    const seen = new Set(existing.map(sameEventKey));
    const report: ImportReport = { added: [], duplicates: [], problems: [] };

    const toAdd: Extract<(typeof parsed.rows)[number], { form: unknown }>[] = [];
    for (const row of parsed.rows) {
      if ("errors" in row) {
        report.problems.push(row);
        continue;
      }
      const k = sameEventKey(row.form.input);
      if (seen.has(k)) {
        report.duplicates.push({ row: row.row, title: row.title });
        continue;
      }
      seen.add(k);
      toAdd.push(row);
    }

    // Pictures from each event's page, a few pages at a time. A missing
    // picture never stops the event being added; the reason is reported.
    const pictureNotes = new Map<number, string>();
    if (findPicture) {
      const wanted = toAdd.filter((r) => !r.form.input.imageUrl && r.form.input.websiteUrl);
      for (let i = 0; i < wanted.length; i += PICTURE_FETCHES) {
        await Promise.all(
          wanted.slice(i, i + PICTURE_FETCHES).map(async (r) => {
            try {
              Object.assign(r.form.input, await findPicture(r.form.input.websiteUrl!));
            } catch (error) {
              pictureNotes.set(r.row, error instanceof Error ? error.message : "The picture couldn’t be fetched.");
            }
          }),
        );
      }
    }

    const known = new Map((await locations?.all())?.map((l) => [l.state, l.areas]));
    for (const row of toAdd) {
      const { input, submitterEmail, sourceUrl } = row.form;
      let newArea: string | undefined;
      if (locations && input.state && input.area) {
        const areas = known.get(input.state) ?? [];
        if (!findArea(areas, input.area)) newArea = `${input.area} (${input.state})`;
        input.area = await locations.addArea(input.state, input.area);
        known.set(input.state, [...areas, input.area]);
      }
      const created = await events.create(input, { source: "import", submitterEmail, sourceUrl });
      report.added.push({
        row: row.row,
        title: row.title,
        id: created.id,
        picture: !!input.imageUrl,
        pictureNote: input.imageUrl ? undefined : (pictureNotes.get(row.row) ?? "No website to take a picture from."),
        newArea,
      });
    }
    if (!parsed.rows.length) return { fileName, error: "There are no events under the column names." };
    return { fileName, report };
  } catch (error) {
    if (error instanceof SheetError) return { fileName, error: error.message };
    console.error("Event import failed", error);
    return {
      fileName,
      error: "Something went wrong while importing. Events added before the problem are in the pending list.",
    };
  }
}
