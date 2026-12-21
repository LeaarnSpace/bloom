"use server";

import { refresh } from "next/cache";
import { saveDesignChoice } from "@bloom/designs/choice";

// The design toggle: saves the choice in the bloom-design cookie the main site
// uses (one choice for every Bloom app), then redraws the page in it.
export async function setDesign(formData: FormData) {
  await saveDesignChoice(formData);
  refresh();
}
