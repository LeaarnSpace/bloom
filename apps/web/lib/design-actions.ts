"use server";

import { refresh } from "next/cache";
import { saveDesignChoice } from "@bloom/designs/server";

// The design toggle, for the main site and What's on (one shared cookie).
// Only this visitor's view changes, so no cached page is dropped: the browser
// reloads the page it is on, and the new cookie picks the design.
export async function setDesign(formData: FormData) {
  await saveDesignChoice(formData);
  refresh();
}
